import { uniqueSlug } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";
import { dealSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const deal = await db.deal.findUnique({ where: { id }, include: { items: true } });
  if (!deal) throw new HttpError(404, "Deal not found.");
  return json({ deal });
});

export const PATCH = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const existing = await db.deal.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Deal not found.");
  const { items, ...data } = await parseJson(request, dealSchema);
  const found = await db.product.count({ where: { id: { in: items.map((i) => i.productId) } } });
  if (found !== items.length) throw new HttpError(422, "One of the selected products no longer exists.");
  const slug = data.slug && data.slug !== existing.slug ? await uniqueSlug("deal", data.slug, id) : existing.slug;
  const deal = await db.$transaction(async (tx) => {
    await tx.dealItem.deleteMany({ where: { dealId: id } });
    return tx.deal.update({
      where: { id },
      data: {
        ...data,
        slug,
        price: data.type === "BOGO" ? null : data.price,
        items: { create: data.type === "BOGO" ? [{ productId: items[0].productId, quantity: 1 }] : items },
      },
      include: { items: true },
    });
  });
  return json({ deal });
});

export const DELETE = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  await db.deal.delete({ where: { id } });
  return json({ ok: true });
});
