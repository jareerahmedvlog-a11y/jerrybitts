import { uniqueSlug } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";
import { categorySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const existing = await db.category.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Category not found.");
  const data = await parseJson(request, categorySchema);
  const slug = data.slug && data.slug !== existing.slug ? await uniqueSlug("category", data.slug, id) : existing.slug;
  const category = await db.category.update({ where: { id }, data: { ...data, slug } });
  return json({ category });
});

export const DELETE = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const count = await db.product.count({ where: { categoryId: id } });
  if (count > 0) {
    throw new HttpError(409, `This category still has ${count} product(s). Move or delete them first, or deactivate the category.`);
  }
  await db.category.delete({ where: { id } });
  return json({ ok: true });
});
