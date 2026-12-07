import { uniqueSlug } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";
import { branchSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const existing = await db.branch.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Branch not found.");
  const data = await parseJson(request, branchSchema);
  const slug = data.slug && data.slug !== existing.slug ? await uniqueSlug("branch", data.slug, id) : existing.slug;
  const branch = await db.branch.update({ where: { id }, data: { ...data, slug } });
  return json({ branch });
});

export const DELETE = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  // Orders keep the branch name snapshot; their branch link is cleared automatically.
  await db.branch.delete({ where: { id } });
  return json({ ok: true });
});
