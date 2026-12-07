import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUSES } from "@/lib/format";
import { handle, json } from "@/lib/http";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const PKT_OFFSET = "+05:00";

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const branchId = url.searchParams.get("branchId");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const q = url.searchParams.get("q")?.trim();
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(5, Number(url.searchParams.get("pageSize") ?? 25) || 25));

  const where: Prisma.OrderWhereInput = {};
  if (status === "ACTIVE") where.status = { in: ["NEW", "ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY"] };
  else if (status && ORDER_STATUSES.includes(status as OrderStatus)) where.status = status as OrderStatus;
  if (branchId) where.branchId = branchId;
  if (from || to) {
    where.createdAt = {};
    if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) where.createdAt.gte = new Date(`${from}T00:00:00${PKT_OFFSET}`);
    if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) where.createdAt.lte = new Date(`${to}T23:59:59.999${PKT_OFFSET}`);
  }
  if (q) {
    const digits = q.replace(/\D/g, "");
    const or: Prisma.OrderWhereInput[] = [
      { orderNumber: { contains: q.toUpperCase() } },
      { customerName: { contains: q, mode: "insensitive" } },
    ];
    if (digits.length >= 4) or.push({ phone: { contains: digits.replace(/^0/, "").replace(/^92/, "") } });
    where.OR = or;
  }

  const [total, orders] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { items: { select: { name: true, optionName: true, quantity: true, freeQuantity: true } } },
    }),
  ]);

  return json({ total, page, pageSize, orders });
});
