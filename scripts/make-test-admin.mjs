// Creates a throwaway admin for browser testing (removed again by scripts/cleanup-test-data.mjs).
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

const BASE = process.argv[2] || "http://localhost:3000";
const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]),
);
const login = await fetch(`${BASE}/api/admin/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }),
});
const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
const password = `Ui-${randomBytes(9).toString("base64url")}`;
const res = await fetch(`${BASE}/api/admin/admins`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Cookie: cookie },
  body: JSON.stringify({ name: "UI Test", email: "uitest@jerrybites.local", password, role: "OWNER" }),
});
console.log(res.status, res.status === 201 ? `uitest@jerrybites.local ${password}` : await res.text());
