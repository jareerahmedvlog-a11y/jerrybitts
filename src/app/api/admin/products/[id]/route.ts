import { uniqueSlug } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";
import { productSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const product = await db.product.findUnique({
    where: { id },
    include: {
      options: { orderBy: { sortOrder: "asc" } },
      dealItems: { include: { deal: { select: { id: true, title: true } } } },
    },
  });
  if (!product) throw new HttpError(404, "Product not found.");
  return json({ product });
});

export const PATCH = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const existing = await db.product.findUnique({ where: { id }, include: { options: true } });
  if (!existing) throw new HttpError(404, "Product not found.");
  const { options, ...data } = await parseJson(request, productSchema);
  const slug = data.slug && data.slug !== existing.slug ? await uniqueSlug("product", data.slug, id) : existing.slug;

  const keepIds = new Set(options.filter((o) => o.id).map((o) => o.id!));
  const product = await db.$transaction(async (tx) => {
    await tx.productOption.deleteMany({ where: { productId: id, id: { notIn: [...keepIds] } } });
    for (const { id: optionId, ...o } of options) {
      if (optionId && existing.options.some((e) => e.id === optionId)) {
        await tx.productOption.update({ where: { id: optionId }, data: o });
      } else {
        await tx.productOption.create({ data: { ...o, productId: id } });
      }
    }
    return tx.product.update({
      where: { id },
      data: { ...data, slug },
      include: { options: { orderBy: { sortOrder: "asc" } } },
    });
  });
  return json({ product });
});

export const DELETE = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const product = await db.product.findUnique({
    where: { id },
    include: { dealItems: { include: { deal: { select: { title: true } } } } },
  });
  if (!product) throw new HttpError(404, "Product not found.");
  if (product.dealItems.length > 0) {
    const names = product.dealItems.map((d) => d.deal.title).join(", ");
    throw new HttpError(409, `Remove this product from these deals first: ${names}. Or deactivate it instead.`);
  }
  // Past orders keep their own name/price snapshot, so deleting is safe for order history.
  await db.product.delete({ where: { id } });
  return json({ ok: true });
});
