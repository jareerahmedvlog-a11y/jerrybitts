// End-to-end API checks against a running server.
// Usage: node scripts/api-smoke-test.mjs [baseUrl]   (default http://localhost:3000)
// Creates clearly-labelled test records and removes the ones that can be removed.
import { readFileSync } from "node:fs";
import { Document, NodeIO } from "@gltf-transform/core";
import sharp from "sharp";

const BASE = process.argv[2] || "http://localhost:3000";
const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);

let pass = 0;
let fail = 0;
const results = [];
function check(name, ok, detail = "") {
  if (ok) pass++;
  else fail++;
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

let cookie = "";
async function call(path, { method = "GET", json, body, headers = {}, auth = true } = {}) {
  const res = await fetch(BASE + path, {
    method,
    redirect: "manual",
    headers: {
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(auth && cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : body,
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie && setCookie.startsWith("jb_admin=")) cookie = setCookie.split(";")[0];
  let data = null;
  const text = await res.text();
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, headers: res.headers };
}

const uid = Date.now().toString(36);
const phone = `03${String(Math.floor(100000000 + Math.random() * 899999999))}`;

// ---------- Auth & authorization ----------
let r = await call("/api/admin/stats", { auth: false });
check("Admin API blocked without session", r.status === 401, `status ${r.status}`);
r = await call("/admin", { auth: false });
check("Admin page redirects to login without session", r.status === 307 && /\/admin\/login/.test(r.headers.get("location") ?? ""), `status ${r.status}`);
r = await call("/api/admin/products", { auth: false, method: "POST", json: { name: "x" } });
check("Admin write blocked without session", r.status === 401, `status ${r.status}`);
r = await call("/api/admin/auth/login", { method: "POST", json: { email: env.ADMIN_EMAIL, password: "wrong-password-123" } });
check("Wrong password rejected", r.status === 401, `status ${r.status}`);
r = await call("/api/admin/auth/login", { method: "POST", json: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD } });
check("Admin login works", r.status === 200 && !!cookie, `status ${r.status}`);
r = await call("/api/admin/auth/me");
check("Session recognised", r.status === 200 && r.data?.admin?.email === env.ADMIN_EMAIL.toLowerCase());
r = await call("/api/admin/categories", { method: "POST", json: { name: "Evil" }, headers: { Origin: "https://evil.example" } });
check("Cross-site admin write blocked (CSRF)", r.status === 403, `status ${r.status}`);

// ---------- Menu & products ----------
r = await call("/api/admin/categories");
const rolls = r.data.categories.find((c) => c.slug === "rolls");
check("Categories load", !!rolls);

r = await call("/api/admin/products", {
  method: "POST",
  json: { name: `Test Roll ${uid}`, categoryId: rolls.id, price: 777, description: "Smoke test product", ingredients: ["Paratha", "Chicken"] },
});
const product = r.data?.product;
check("Product creation works", r.status === 201 && !!product, `status ${r.status} ${JSON.stringify(r.data?.details ?? "")}`);
if (!product) {
  console.log(results.join("\n"));
  console.log("Product creation response:", r.status, JSON.stringify(r.data).slice(0, 800));
  process.exit(1);
}

let menu = (await call("/api/menu", { auth: false })).data.menu;
check("New product appears on website menu", menu.products.some((p) => p.id === product.id && p.price === 777));

const full = (await call(`/api/admin/products/${product.id}`)).data.product;
const editPayload = {
  name: full.name,
  slug: full.slug,
  description: full.description,
  categoryId: full.categoryId,
  price: 820,
  promoPrice: 700,
  promoActive: true,
  promoLabel: "Test promo",
  ingredients: full.ingredients,
  options: [],
};
r = await call(`/api/admin/products/${product.id}`, { method: "PATCH", json: editPayload });
check("Product editing works", r.status === 200, `status ${r.status} ${JSON.stringify(r.data?.details ?? "")}`);
menu = (await call("/api/menu", { auth: false })).data.menu;
const edited = menu.products.find((p) => p.id === product.id);
check("Price + promo change appears on website", edited?.price === 820 && edited?.promoPrice === 700);

r = await call(`/api/admin/products/${product.id}`, {
  method: "PATCH",
  json: { ...editPayload, promoEndsAt: new Date(Date.now() - 60_000).toISOString() },
});
menu = (await call("/api/menu", { auth: false })).data.menu;
check("Expired promotion stops applying", menu.products.find((p) => p.id === product.id)?.promoPrice === null);

r = await call("/api/admin/products", { method: "POST", json: { name: "", categoryId: rolls.id } });
check("Product validation rejects bad input", r.status === 422 && !!r.data?.details?.fieldErrors?.name, `status ${r.status}`);

// ---------- Uploads ----------
const png = await sharp({ create: { width: 64, height: 48, channels: 3, background: "#d7262e" } }).png().toBuffer();
let form = new FormData();
form.append("kind", "image");
form.append("file", new Blob([png], { type: "image/png" }), "test.png");
r = await call("/api/admin/uploads", { method: "POST", body: form });
check("Image upload works", r.status === 201 && /\/media\/images\/.+\.webp$/.test(r.data?.url ?? ""), `status ${r.status}`);
if (r.data?.url) {
  const img = await fetch(BASE + r.data.url);
  check("Uploaded image is served", img.status === 200 && img.headers.get("content-type") === "image/webp");
}
form = new FormData();
form.append("kind", "image");
form.append("file", new Blob([Buffer.from("not an image")], { type: "image/png" }), "fake.png");
r = await call("/api/admin/uploads", { method: "POST", body: form });
check("Fake image rejected", r.status === 415, `status ${r.status}`);

const doc = new Document();
const buffer = doc.createBuffer();
const positions = doc
  .createAccessor()
  .setType("VEC3")
  .setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]))
  .setBuffer(buffer);
const indices = doc.createAccessor().setType("SCALAR").setArray(new Uint16Array([0, 1, 2, 2, 1, 3])).setBuffer(buffer);
const prim = doc.createPrimitive().setAttribute("POSITION", positions).setIndices(indices).setMaterial(doc.createMaterial("m"));
const mesh = doc.createMesh("quad").addPrimitive(prim);
doc.createScene().addChild(doc.createNode("n").setMesh(mesh));
const glb = await new NodeIO().writeBinary(doc);
form = new FormData();
form.append("kind", "model");
form.append("file", new Blob([glb], { type: "model/gltf-binary" }), "test.glb");
r = await call("/api/admin/uploads", { method: "POST", body: form });
check("GLB upload works", r.status === 201 && /\/media\/models\/.+\.glb$/.test(r.data?.url ?? ""), `status ${r.status} ${JSON.stringify(r.data)}`);
const modelUrl = r.data?.url;
if (modelUrl) {
  const m = await fetch(BASE + modelUrl);
  const bytes = new Uint8Array(await m.arrayBuffer());
  check("Uploaded GLB is served as valid glTF", m.status === 200 && String.fromCharCode(...bytes.slice(0, 4)) === "glTF");
  r = await call(`/api/admin/products/${product.id}`, { method: "PATCH", json: { ...editPayload, modelUrl, model3dEnabled: true } });
  menu = (await call("/api/menu", { auth: false })).data.menu;
  check("Product 3D model shows on website data", menu.products.find((p) => p.id === product.id)?.modelUrl === modelUrl);
  await call(`/api/admin/products/${product.id}`, { method: "PATCH", json: { ...editPayload, modelUrl, model3dEnabled: false } });
  menu = (await call("/api/menu", { auth: false })).data.menu;
  check("Disabling 3D hides the model (photo fallback)", menu.products.find((p) => p.id === product.id)?.modelUrl === null);
}
form = new FormData();
form.append("kind", "model");
form.append("file", new Blob([Buffer.from("glTFgarbage-garbage-garbage")], { type: "model/gltf-binary" }), "bad.glb");
r = await call("/api/admin/uploads", { method: "POST", body: form });
check("Corrupt GLB rejected", r.status === 415, `status ${r.status}`);

// ---------- Deals ----------
r = await call("/api/admin/deals", {
  method: "POST",
  json: { type: "BUNDLE", title: `Test Deal ${uid}`, price: 1500, badge: "Test", items: [{ productId: product.id, quantity: 2 }], categoryId: rolls.id },
});
const deal = r.data?.deal;
check("Deal creation works", r.status === 201 && !!deal, `status ${r.status} ${JSON.stringify(r.data?.details ?? "")}`);
menu = (await call("/api/menu", { auth: false })).data.menu;
check("Deal appears on website", menu.deals.some((d) => d.id === deal.id && d.price === 1500));
r = await call(`/api/admin/deals/${deal.id}`, {
  method: "PATCH",
  json: { type: "BUNDLE", title: `Test Deal ${uid}`, price: 1450, items: [{ productId: product.id, quantity: 2 }], active: false },
});
menu = (await call("/api/menu", { auth: false })).data.menu;
check("Disabled deal disappears from website", r.status === 200 && !menu.deals.some((d) => d.id === deal.id));

// ---------- Branches ----------
r = await call("/api/admin/branches", { method: "POST", json: { name: `Test Branch ${uid}`, address: "Test address, Karachi", phone: "+92 300 0000000" } });
const branch = r.data?.branch;
check("Branch creation works", r.status === 201 && !!branch, `status ${r.status}`);
r = await call(`/api/admin/branches/${branch.id}`, {
  method: "PATCH",
  json: { name: `Test Branch ${uid}`, address: "Updated address, Karachi", hours: "Daily 12pm - 2am", acceptingOrders: true },
});
check("Branch editing works", r.status === 200 && r.data?.branch?.hours === "Daily 12pm - 2am");

// ---------- Ordering ----------
const site = (await call("/api/menu", { auth: false })).data;
const shapater = site.menu.products.find((p) => p.slug === "giant-shapater-roll");
const smallPizza = site.menu.products.find((p) => p.slug === "small-pizza");
const regular = site.menu.products.find((p) => p.slug === "regular-pizza");
const squad = site.menu.deals.find((d) => d.slug === "3-shapater-rolls");
const realBranch = site.branches[0];
const lines = [
  { key: `p:${shapater.id}:`, kind: "product", id: shapater.id, quantity: 2 },
  { key: `d:${squad.id}`, kind: "deal", id: squad.id, quantity: 1 },
  { key: `p:${smallPizza.id}:${smallPizza.options[0].id}`, kind: "product", id: smallPizza.id, optionId: smallPizza.options[0].id, quantity: 1 },
  { key: `p:${regular.id}:`, kind: "product", id: regular.id, quantity: 1 },
];
const expectedSubtotal = 600 * 2 + 1400 + smallPizza.options[0].price + 1100;

r = await call("/api/quote", { auth: false, method: "POST", json: { lines, fulfillment: "TAKEAWAY" } });
check("Server quote calculates totals", r.data?.quote?.subtotal === expectedSubtotal, `got ${r.data?.quote?.subtotal}, expected ${expectedSubtotal}`);
check("BOGO free item applied", r.data?.quote?.lines.find((l) => l.id === regular.id)?.freeQuantity === 1);

r = await call("/api/orders", {
  auth: false,
  method: "POST",
  json: { lines, customerName: "Test Customer", phone, branchId: realBranch.id, fulfillment: "DELIVERY", address: "", idempotencyKey: `test-${uid}-a-xxxxxxxx` },
});
check("Delivery requires an address", r.status === 422 && !!r.data?.details?.fieldErrors?.address, `status ${r.status}`);

r = await call("/api/orders", {
  auth: false,
  method: "POST",
  json: { lines, customerName: "Test Customer", phone: "12345", branchId: realBranch.id, fulfillment: "TAKEAWAY", idempotencyKey: `test-${uid}-b-xxxxxxxx` },
});
check("Invalid phone rejected", r.status === 422 && !!r.data?.details?.fieldErrors?.phone, `status ${r.status}`);

const tamperedLines = lines.map((l) => ({ ...l, price: 1, unitPrice: 1 }));
const key = `test-${uid}-order-xxxxxxxx`;
r = await call("/api/orders", {
  auth: false,
  method: "POST",
  json: {
    lines: tamperedLines,
    customerName: "Test Customer",
    phone,
    branchId: realBranch.id,
    fulfillment: "TAKEAWAY",
    instructions: "Smoke test - please ignore",
    idempotencyKey: key,
    total: 1,
  },
});
const order = r.data;
check("Order saved (takeaway, no address needed)", r.status === 201 && /^JB-\d{6}-\d{4,}$/.test(order?.orderNumber ?? ""), `status ${r.status} ${JSON.stringify(r.data)}`);
check("Server ignores client-sent prices", order?.total === expectedSubtotal, `total ${order?.total}`);

r = await call("/api/orders", {
  auth: false,
  method: "POST",
  json: { lines, customerName: "Test Customer", phone, branchId: realBranch.id, fulfillment: "TAKEAWAY", idempotencyKey: key },
});
check("Duplicate submission returns the same order", r.status === 200 && r.data?.duplicate === true && r.data?.orderNumber === order?.orderNumber);

r = await call("/api/orders", {
  auth: false,
  method: "POST",
  json: { lines, customerName: "Test Customer", phone, branchId: realBranch.id, fulfillment: "TAKEAWAY", idempotencyKey: `test-${uid}-price-xxxx`, expectedTotal: 5 },
});
check("Stale client total triggers price re-check", r.status === 409 && r.data?.details?.priceChanged === true, `status ${r.status}`);

r = await call(`/api/orders/${order.token}`, { auth: false });
check("Customer status page data", r.status === 200 && r.data?.order?.status === "NEW" && !("phone" in r.data.order));

r = await call("/api/admin/orders?status=NEW");
const adminOrder = r.data?.orders?.find((o) => o.orderNumber === order.orderNumber);
check("New order visible in admin New Orders", !!adminOrder);
r = await call(`/api/admin/orders?q=${encodeURIComponent(order.orderNumber)}`);
check("Search by order number", r.data?.orders?.length === 1);
r = await call(`/api/admin/orders?q=${phone}`);
check("Search by phone", r.data?.orders?.some((o) => o.orderNumber === order.orderNumber));
r = await call(`/api/admin/orders?branchId=${realBranch.id}`);
check("Filter by branch", r.data?.orders?.some((o) => o.orderNumber === order.orderNumber));

r = await call("/api/admin/orders/feed?since=" + encodeURIComponent(new Date(Date.now() - 60_000).toISOString()));
check("Live feed reports the new order", r.data?.latest?.some((o) => o.orderNumber === order.orderNumber) && r.data?.newCount >= 1);

const stats1 = (await call("/api/admin/stats")).data.stats;
for (const status of ["ACCEPTED", "PREPARING", "READY", "COMPLETED"]) {
  r = await call(`/api/admin/orders/${adminOrder.id}`, { method: "PATCH", json: { status, note: `smoke ${status}` } });
  check(`Status -> ${status}`, r.status === 200 && r.data?.order?.status === status);
}
r = await call(`/api/admin/orders/${adminOrder.id}`);
check("Status history recorded", r.data?.order?.history?.length >= 5);
check("Item price snapshots stored", r.data?.order?.items?.every((i) => i.unitPrice > 0 && i.name));
const stats2 = (await call("/api/admin/stats")).data.stats;
check("Dashboard counts come from real records", stats2.completedOrders === stats1.completedOrders + 1 && stats2.totalOrders >= 1);

r = await call(`/api/orders/${order.token}`, { auth: false });
check("Customer sees updated status", r.data?.order?.status === "COMPLETED");

// Price change after ordering must not affect stored orders
await call(`/api/admin/products/${product.id}`, { method: "PATCH", json: { ...editPayload, price: 999, promoActive: false } });
r = await call(`/api/admin/orders/${adminOrder.id}`);
check("Old order keeps its original total", r.data?.order?.total === expectedSubtotal);

// ---------- Cleanup ----------
r = await call(`/api/admin/products/${product.id}`, { method: "DELETE" });
check("Product in a deal cannot be deleted (safe guard)", r.status === 409);
await call(`/api/admin/deals/${deal.id}`, { method: "DELETE" });
r = await call(`/api/admin/products/${product.id}`, { method: "DELETE" });
check("Product deletion works", r.status === 200);
r = await call(`/api/admin/branches/${branch.id}`, { method: "DELETE" });
check("Branch deletion works", r.status === 200);
r = await call("/api/admin/auth/logout", { method: "POST" });
cookie = "";
r = await call("/api/admin/stats");
check("Logged out session is rejected", r.status === 401);

console.log(results.join("\n"));
console.log(`\n${pass} passed, ${fail} failed`);
console.log(`Test order left in records for inspection: ${order?.orderNumber} (marked "Smoke test - please ignore")`);
process.exit(fail ? 1 : 0);
