"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckIcon, PhoneIcon } from "@/components/ui/icons";
import { displayPhone, formatDateTime, formatPKR, STATUS_CUSTOMER_LABEL, telLink } from "@/lib/format";
import { rememberLastOrder } from "@/lib/last-order";
import type { OrderStatus } from "@/lib/types";
import { useExperience } from "@/state/experience";

export type PublicOrder = {
  orderNumber: string;
  status: OrderStatus;
  customerName: string;
  branchName: string;
  branchPhone: string | null;
  fulfillment: "DELIVERY" | "TAKEAWAY";
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  items: { name: string; optionName: string | null; quantity: number; freeQuantity: number; lineTotal: number; promoLabel: string | null }[];
};

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "NEW", label: "Received" },
  { status: "ACCEPTED", label: "Accepted" },
  { status: "PREPARING", label: "Preparing" },
  { status: "READY", label: "Ready" },
  { status: "COMPLETED", label: "Completed" },
];
const RANK: Record<OrderStatus, number> = { NEW: 0, ACCEPTED: 1, PREPARING: 2, READY: 3, OUT_FOR_DELIVERY: 3, COMPLETED: 4, CANCELLED: -1 };

export function OrderStatusView({ token, initial }: { token: string; initial: PublicOrder }) {
  const [order, setOrder] = useState(initial);
  const { mode } = useExperience();
  const dark = mode === "3d";

  useEffect(() => {
    rememberLastOrder(token, order.orderNumber);
  }, [token, order.orderNumber]);

  useEffect(() => {
    if (order.status === "COMPLETED" || order.status === "CANCELLED") return;
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${token}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setOrder((o) => ({ ...o, status: data.order.status }));
        }
      } catch {
        // retry on next tick
      }
    }, 15000);
    return () => clearInterval(id);
  }, [token, order.status]);

  const rank = RANK[order.status];
  const steps = STEPS.map((s) =>
    s.status === "READY" && order.fulfillment === "DELIVERY" ? { ...s, label: order.status === "OUT_FOR_DELIVERY" ? "On the way" : "Ready" } : s,
  );
  const muted = dark ? "text-cream/60" : "text-ink/60";
  const surface = dark ? "bg-charcoal ring-white/10" : "bg-white ring-black/5 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.3)]";

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-5 pb-28 pt-14 text-center">
      <span className="grid size-24 animate-pop place-items-center rounded-full bg-brand-red text-white shadow-[0_30px_80px_-20px_rgba(215,38,46,0.8)]">
        <CheckIcon size={48} />
      </span>
      <div>
        <h1 className="display text-5xl sm:text-7xl">Your order has been received!</h1>
        <p className={`mt-4 text-lg ${muted}`}>Thank you for choosing Jerry Bites Express.</p>
      </div>
      <div className={`w-full rounded-[28px] p-6 ring-1 sm:p-8 ${surface}`}>
        <p className="eyebrow opacity-50">Order number</p>
        <p className="display mt-2 text-5xl tracking-wider text-brand-red sm:text-6xl">{order.orderNumber}</p>
        <p className={`mt-2 text-sm ${muted}`}>Placed {formatDateTime(order.createdAt)} · {order.branchName}</p>

        <div className="mt-8 rounded-2xl bg-brand-red/10 px-5 py-4 text-left" role="status" aria-live="polite">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-red">Current status</p>
          <p className="mt-1 text-lg font-extrabold">{STATUS_CUSTOMER_LABEL[order.status]}</p>
          {order.status === "NEW" && (
            <p className={`mt-1 text-sm ${muted}`}>The branch will review your order shortly. This page updates automatically.</p>
          )}
        </div>

        {order.status !== "CANCELLED" && (
          <ol className="mt-8 grid grid-cols-5 gap-2">
            {steps.map((s, i) => (
              <li key={s.status} className="flex flex-col items-center gap-2">
                <span
                  className={`grid size-9 place-items-center rounded-full text-sm font-extrabold transition ${
                    i <= rank ? "bg-brand-red text-white" : dark ? "bg-white/10 text-cream/40" : "bg-ink/5 text-ink/40"
                  }`}
                >
                  {i < rank ? <CheckIcon size={16} /> : i + 1}
                </span>
                <span className={`text-[0.65rem] font-extrabold uppercase tracking-wider ${i <= rank ? "" : muted}`}>{s.label}</span>
              </li>
            ))}
          </ol>
        )}

        <ul className="mt-8 flex flex-col gap-3 border-t border-current/10 pt-6 text-left text-sm">
          {order.items.map((i, k) => (
            <li key={k} className="flex justify-between gap-4">
              <span>
                <strong>{i.quantity} x</strong> {i.name}
                {i.optionName && <span className={muted}> · {i.optionName}</span>}
                {i.freeQuantity > 0 && <span className="font-bold text-brand-red"> (+{i.freeQuantity} free)</span>}
              </span>
              <span className="font-bold">{formatPKR(i.lineTotal)}</span>
            </li>
          ))}
          {order.deliveryFee > 0 && (
            <li className="flex justify-between">
              <span className={muted}>Delivery</span>
              <span className="font-bold">{formatPKR(order.deliveryFee)}</span>
            </li>
          )}
          <li className="mt-2 flex items-end justify-between border-t border-current/10 pt-4">
            <span className="font-extrabold">Total</span>
            <span className="display text-3xl">{formatPKR(order.total)}</span>
          </li>
        </ul>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {order.branchPhone && (
          <a href={telLink(order.branchPhone)} className="btn-ghost">
            <PhoneIcon size={16} /> Call {displayPhone(order.branchPhone)}
          </a>
        )}
        <Link href="/order/track" className="btn-ghost">
          Find an order later
        </Link>
        <Link href="/menu" className="btn-primary">
          Order something else
        </Link>
      </div>
      <p className={`max-w-md text-xs ${muted}`}>
        Save your order number <strong className="text-brand-red">{order.orderNumber}</strong> or the mobile you used.
        You can find this order again anytime at <Link href="/order/track" className="underline underline-offset-2">Find your order</Link>.
      </p>
    </div>
  );
}
