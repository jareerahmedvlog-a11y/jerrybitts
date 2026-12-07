import { uniqueSlug } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";
import { productSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const products = await db.product.findMany({
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    include: {
      category: { select: { id: true, name: true } },
      options: { orderBy: { sortOrder: "asc" } },
      _count: { select: { dealItems: true, orderItems: true } },
    },
  });
  return json({ products });
});

export const POST = handle(async (request: Request) => {
  await requireAdmin(request);
  const { options, ...data } = await parseJson(request, productSchema);
  const category = await db.category.findUnique({ where: { id: data.categoryId } });
  if (!category) throw new HttpError(422, "Category not found.", { fieldErrors: { categoryId: "Choose a category." } });
  const slug = await uniqueSlug("product", data.slug || data.name);
  const product = await db.product.create({
    data: {
      ...data,
      slug,
      options: {
        create: options.map((o) => ({ name: o.name, description: o.description, price: o.price, active: o.active, sortOrder: o.sortOrder })),
      },
    },
    include: { options: true },
  });
  return json({ product }, 201);
});
