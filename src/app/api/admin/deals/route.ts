import { uniqueSlug } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";
import { dealSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function assertProductsExist(ids: string[]) {
  const found = await db.product.count({ where: { id: { in: ids } } });
  if (found !== ids.length) throw new HttpError(422, "One of the selected products no longer exists.");
}

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const deals = await db.deal.findMany({
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: {
      category: { select: { id: true, name: true } },
      items: { include: { product: { select: { id: true, name: true, price: true } } } },
      _count: { select: { orderItems: true } },
    },
  });
  return json({ deals });
});

export const POST = handle(async (request: Request) => {
  await requireAdmin(request);
  const { items, ...data } = await parseJson(request, dealSchema);
  await assertProductsExist(items.map((i) => i.productId));
  const slug = await uniqueSlug("deal", data.slug || data.title);
  const deal = await db.deal.create({
    data: {
      ...data,
      price: data.type === "BOGO" ? null : data.price,
      slug,
      items: { create: data.type === "BOGO" ? [{ productId: items[0].productId, quantity: 1 }] : items },
    },
    include: { items: true },
  });
  return json({ deal }, 201);
});
