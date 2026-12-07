import { hashPassword, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, json, parseJson } from "@/lib/http";
import { newAdminSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  await requireAdmin(request, { ownerOnly: true });
  const admins = await db.adminUser.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true },
  });
  return json({ admins });
});

export const POST = handle(async (request: Request) => {
  await requireAdmin(request, { ownerOnly: true });
  const body = await parseJson(request, newAdminSchema);
  const admin = await db.adminUser.create({
    data: { name: body.name, email: body.email, role: body.role, passwordHash: await hashPassword(body.password) },
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  return json({ admin }, 201);
});
