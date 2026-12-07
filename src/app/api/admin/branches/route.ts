import { uniqueSlug } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, json, parseJson } from "@/lib/http";
import { branchSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const branches = await db.branch.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { orders: true } } },
  });
  return json({ branches });
});

export const POST = handle(async (request: Request) => {
  await requireAdmin(request);
  const data = await parseJson(request, branchSchema);
  const slug = await uniqueSlug("branch", data.slug || data.name);
  const branch = await db.branch.create({ data: { ...data, slug } });
  return json({ branch }, 201);
});
