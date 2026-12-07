import { uniqueSlug } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, json, parseJson } from "@/lib/http";
import { categorySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const categories = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true, deals: true } } },
  });
  return json({ categories });
});

export const POST = handle(async (request: Request) => {
  await requireAdmin(request);
  const data = await parseJson(request, categorySchema);
  const slug = await uniqueSlug("category", data.slug || data.name);
  const category = await db.category.create({ data: { ...data, slug } });
  return json({ category }, 201);
});
