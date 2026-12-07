import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { z } from "zod";
import { db } from "./db";
import { HttpError } from "./http";
import { getMenuData } from "./menu";
import { quoteSelection } from "./pricing";
import type { orderSchema } from "./validation";
import { notifyNewOrderOnWhatsApp } from "./whatsapp";

type OrderInput = z.infer<typeof orderSchema>;

function orderNumberFor(seq: number, date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `JB-${get("year")}${get("month")}${get("day")}-${String(seq).padStart(4, "0")}`;
}

export function hashIp(ip: string) {
  return createHash("sha256")
    .update(`${process.env.AUTH_SECRET ?? ""}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}

async function findByIdempotencyKey(key: string) {
  return db.order.findUnique({
    where: { idempotencyKey: key },
    select: { orderNumber: true, publicToken: true, status: true, total: true },
  });
}

export async function createOrder(input: OrderInput, meta: { ip: string; userAgent: string | null }) {
  const existing = await findByIdempotencyKey(input.idempotencyKey);
  if (existing) return { ...existing, duplicate: true };

  const recentFromPhone = await db.order.count({
    where: { phone: input.phone, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
  });
  if (recentFromPhone >= 4) {
    throw new HttpError(429, "We have received several orders from this number in the last few minutes. Please call the branch if you need help.");
  }

  const [settings, branch, menu] = await Promise.all([
    db.siteSettings.findUnique({ where: { id: 1 } }),
    db.branch.findUnique({ where: { id: input.branchId } }),
    getMenuData(),
  ]);
  if (!settings) throw new HttpError(503, "Ordering is not configured yet.");
  if (!settings.acceptingOrders) throw new HttpError(503, "We are not accepting online orders right now. Please call your nearest branch.");
  if (!branch || !branch.active) throw new HttpError(422, "Please choose an available branch.", { fieldErrors: { branchId: "Choose a branch." } });
  if (!branch.acceptingOrders) {
    throw new HttpError(422, `${branch.name} is not accepting online orders right now.`, {
      fieldErrors: { branchId: "This branch is not taking online orders right now." },
    });
  }
  if (input.fulfillment === "DELIVERY" && (!settings.deliveryEnabled || !branch.deliveryAvailable)) {
    throw new HttpError(422, "Delivery is not available for this branch. Please choose takeaway.", {
      fieldErrors: { fulfillment: "Delivery is not available here." },
    });
  }
  if (input.fulfillment === "TAKEAWAY" && (!settings.takeawayEnabled || !branch.takeawayAvailable)) {
    throw new HttpError(422, "Takeaway is not available for this branch.", {
      fieldErrors: { fulfillment: "Takeaway is not available here." },
    });
  }

  const quote = quoteSelection(input.lines, menu, {
    fulfillment: input.fulfillment,
    deliveryFee: settings.deliveryFee,
    freeDeliveryMinimum: settings.freeDeliveryMinimum,
    minimumOrderAmount: settings.minimumOrderAmount,
  });
  if (!quote.valid) throw new HttpError(409, quote.errors[0] ?? "Some items are unavailable.", { quote });
  if (input.expectedTotal != null && input.expectedTotal !== quote.total) {
    throw new HttpError(409, "Prices were updated since you started. Please review your new total.", {
      quote,
      priceChanged: true,
    });
  }

  const publicToken = randomBytes(18).toString("base64url");
  const now = new Date();

  try {
    const order = await db.$transaction(async (tx) => {
      const [{ nextval }] = await tx.$queryRaw<{ nextval: bigint }[]>`SELECT nextval(pg_get_serial_sequence('"Order"', 'seq'))`;
      const seq = Number(nextval);
      const customer = await tx.customer.upsert({
        where: { phone: input.phone },
        update: {
          name: input.customerName,
          orderCount: { increment: 1 },
          ...(input.address ? { lastAddress: input.address } : {}),
        },
        create: { phone: input.phone, name: input.customerName, lastAddress: input.address, orderCount: 1 },
      });
      return tx.order.create({
        data: {
          seq,
          orderNumber: orderNumberFor(seq, now),
          publicToken,
          customerId: customer.id,
          customerName: input.customerName,
          phone: input.phone,
          branchId: branch.id,
          branchName: branch.name,
          fulfillment: input.fulfillment,
          address: input.fulfillment === "DELIVERY" ? input.address : null,
          instructions: input.instructions,
          subtotal: quote.subtotal,
          deliveryFee: quote.deliveryFee,
          total: quote.total,
          idempotencyKey: input.idempotencyKey,
          clientIpHash: hashIp(meta.ip),
          userAgent: meta.userAgent?.slice(0, 300) ?? null,
          items: {
            create: quote.lines.map((l) => ({
              kind: l.kind === "deal" ? "DEAL" : "PRODUCT",
              productId: l.kind === "product" ? l.id : null,
              dealId: l.kind === "deal" ? l.id : null,
              optionId: l.optionId,
              name: l.name,
              optionName: l.optionName,
              unitPrice: l.unitPrice,
              quantity: l.quantity,
              freeQuantity: l.freeQuantity,
              lineTotal: l.lineTotal,
              promoLabel: l.promoLabel,
              components: l.components ?? Prisma.JsonNull,
            })),
          },
          history: { create: { status: "NEW", note: "Order placed online" } },
        },
        include: { items: true },
      });
    });

    if (settings.whatsappNotifyEnabled && settings.whatsappNotifyNumber) {
      void notifyNewOrderOnWhatsApp(settings.whatsappNotifyNumber, order).catch((e) =>
        console.warn("[whatsapp] notification failed:", e instanceof Error ? e.message : e),
      );
    }

    return { orderNumber: order.orderNumber, publicToken: order.publicToken, status: order.status, total: order.total, duplicate: false };
  } catch (error) {
    // Two identical submissions racing each other: return the one that won.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const again = await findByIdempotencyKey(input.idempotencyKey);
      if (again) return { ...again, duplicate: true };
    }
    throw error;
  }
}

const BUSINESS_UTC_OFFSET_MIN = 5 * 60; // Pakistan Standard Time, no daylight saving

export function startOfBusinessDay(date = new Date()) {
  const local = new Date(date.getTime() + BUSINESS_UTC_OFFSET_MIN * 60_000);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - BUSINESS_UTC_OFFSET_MIN * 60_000);
}

export async function getDashboardStats() {
  const today = startOfBusinessDay();
  const [byStatus, sales, todayCount, todaySales] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    db.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { total: true } }),
    db.order.count({ where: { createdAt: { gte: today } } }),
    db.order.aggregate({ where: { createdAt: { gte: today }, status: { not: "CANCELLED" } }, _sum: { total: true } }),
  ]);
  const counts = Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])) as Record<string, number>;
  const total = byStatus.reduce((s, r) => s + r._count._all, 0);
  return {
    totalOrders: total,
    newOrders: counts.NEW ?? 0,
    acceptedOrders: counts.ACCEPTED ?? 0,
    preparingOrders: counts.PREPARING ?? 0,
    readyOrders: counts.READY ?? 0,
    outForDeliveryOrders: counts.OUT_FOR_DELIVERY ?? 0,
    completedOrders: counts.COMPLETED ?? 0,
    cancelledOrders: counts.CANCELLED ?? 0,
    totalSales: sales._sum.total ?? 0,
    todayOrders: todayCount,
    todaySales: todaySales._sum.total ?? 0,
  };
}
