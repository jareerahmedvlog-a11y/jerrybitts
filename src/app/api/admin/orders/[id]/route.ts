import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";
import { orderStatusSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function loadOrder(id: string) {
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: true,
      history: { orderBy: { createdAt: "asc" }, include: { admin: { select: { name: true } } } },
      branch: { select: { id: true, name: true, phone: true, address: true } },
      customer: { select: { orderCount: true, createdAt: true } },
    },
  });
  if (!order) throw new HttpError(404, "Order not found.");
  return order;
}

export const GET = handle(async (request: Request, ctx: Ctx) => {
  await requireAdmin(request);
  const { id } = await ctx.params;
  const order = await loadOrder(id);
  if (!order.acknowledgedAt) {
    await db.order.update({ where: { id }, data: { acknowledgedAt: new Date() } });
  }
  return json({ order });
});

export const PATCH = handle(async (request: Request, ctx: Ctx) => {
  const admin = await requireAdmin(request);
  const { id } = await ctx.params;
  const body = await parseJson(request, orderStatusSchema);
  const current = await db.order.findUnique({ where: { id }, select: { status: true, branchId: true } });
  if (!current) throw new HttpError(404, "Order not found.");

  let branchUpdate: { branchId: string; branchName: string } | undefined;
  if (body.branchId && body.branchId !== current.branchId) {
    const branch = await db.branch.findUnique({ where: { id: body.branchId } });
    if (!branch) throw new HttpError(422, "Branch not found.");
    branchUpdate = { branchId: branch.id, branchName: branch.name };
  }

  const statusChanged = body.status !== current.status;
  if (!statusChanged && !branchUpdate && !body.note) return json({ order: await loadOrder(id) });

  await db.$transaction([
    db.order.update({
      where: { id },
      data: { status: body.status, acknowledgedAt: new Date(), ...(branchUpdate ?? {}) },
    }),
    db.orderStatusHistory.create({
      data: {
        orderId: id,
        status: body.status,
        adminId: admin.id,
        note:
          [branchUpdate ? `Assigned to ${branchUpdate.branchName}` : null, body.note].filter(Boolean).join(" - ") ||
          (statusChanged ? null : "Note added"),
      },
    }),
  ]);
  return json({ order: await loadOrder(id) });
});
