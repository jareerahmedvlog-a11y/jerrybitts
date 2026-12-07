"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeftIcon, PhoneIcon, PrintIcon, WhatsAppIcon } from "@/components/ui/icons";
import { api, useApi } from "@/lib/admin-client";
import { displayPhone, formatDateTime, formatPKR, ORDER_STATUSES, STATUS_LABEL, telLink, whatsappLink } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { useAdmin } from "./AdminShell";
import { Button, Card, inputCls, Notice, PageHeader, StatusBadge } from "./ui";

type Order = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  customerName: string;
  phone: string;
  branchId: string | null;
  branchName: string;
  fulfillment: "DELIVERY" | "TAKEAWAY";
  address: string | null;
  instructions: string | null;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  createdAt: string;
  items: {
    id: string;
    kind: "PRODUCT" | "DEAL";
    name: string;
    optionName: string | null;
    unitPrice: number;
    quantity: number;
    freeQuantity: number;
    lineTotal: number;
    promoLabel: string | null;
    components: { name: string; quantity: number }[] | null;
  }[];
  history: { id: string; status: OrderStatus; note: string | null; createdAt: string; admin: { name: string } | null }[];
  customer: { orderCount: number; createdAt: string } | null;
};

const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  NEW: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "OUT_FOR_DELIVERY"],
  READY: ["OUT_FOR_DELIVERY", "COMPLETED"],
  OUT_FOR_DELIVERY: ["COMPLETED"],
};

export function OrderDetail({ id }: { id: string }) {
  const { refreshFeed } = useAdmin();
  const { data, error, setData } = useApi<{ order: Order }>(`/api/admin/orders/${id}`);
  const { data: branchData } = useApi<{ branches: { id: string; name: string }[] }>("/api/admin/branches");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [custom, setCustom] = useState<OrderStatus | "">("");

  async function update(status: OrderStatus, branchId?: string) {
    if (!data) return;
    if (status === "CANCELLED" && !window.confirm("Cancel this order? The customer will see it as cancelled.")) return;
    setBusy(status + (branchId ?? ""));
    setMsg(null);
    try {
      const res = await api<{ order: Order }>(`/api/admin/orders/${id}`, {
        method: "PATCH",
        json: { status, note: note || null, ...(branchId ? { branchId } : {}) },
      });
      setData(res);
      setNote("");
      setMsg({ tone: "success", text: branchId ? "Branch updated." : `Status changed to ${STATUS_LABEL[status]}.` });
      refreshFeed();
    } catch (e) {
      setMsg({ tone: "error", text: e instanceof Error ? e.message : "Update failed" });
    } finally {
      setBusy(null);
    }
  }

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <div className="h-96 animate-pulse rounded-3xl bg-white/70" />;
  const o = data.order;
  const nextSteps = (NEXT[o.status] ?? []).filter((s) => !(s === "OUT_FOR_DELIVERY" && o.fulfillment === "TAKEAWAY"));

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-ink/60 hover:text-ink">
        <ArrowLeftIcon size={16} /> All orders
      </Link>
      <PageHeader
        title={o.orderNumber}
        description={`Placed ${formatDateTime(o.createdAt)} · ${o.fulfillment === "DELIVERY" ? "Delivery" : "Takeaway"} · ${o.branchName}`}
        actions={
          <>
            <StatusBadge status={o.status} />
            <a href={`/admin/receipt/${o.id}`} target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold ring-1 ring-black/10">
              <PrintIcon size={16} /> Print receipt
            </a>
          </>
        }
      />
      {msg && (
        <div className="mb-6">
          <Notice tone={msg.tone}>{msg.text}</Notice>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-6">
          <Card title="Update status">
            <div className="flex flex-wrap gap-2">
              {nextSteps.map((s) => (
                <Button key={s} variant={s === "CANCELLED" ? "secondary" : "primary"} busy={busy === s} onClick={() => update(s)} className={s === "ACCEPTED" ? "!bg-brand-red" : ""}>
                  {s === "ACCEPTED" ? "Accept order" : `Mark ${STATUS_LABEL[s].toLowerCase()}`}
                </Button>
              ))}
              {nextSteps.length === 0 && <p className="text-sm text-ink/60">This order is {STATUS_LABEL[o.status].toLowerCase()}.</p>}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <input className={inputCls} placeholder="Optional note (saved in the history)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
              <select className={inputCls} value={custom} onChange={(e) => setCustom(e.target.value as OrderStatus)} aria-label="Set any status">
                <option value="">Set any status…</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
              <Button variant="secondary" disabled={!custom} busy={busy === custom} onClick={() => custom && update(custom)}>
                Apply
              </Button>
            </div>
          </Card>

          <Card title="Items">
            <ul className="divide-y divide-black/5">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-start justify-between gap-4 py-3">
                  <div>
                    <p className="font-extrabold">
                      {i.quantity} × {i.name}
                      {i.kind === "DEAL" && <span className="ml-2 chip bg-ink/5 !py-0.5">Deal</span>}
                    </p>
                    {i.optionName && <p className="text-sm text-ink/60">{i.optionName}</p>}
                    {i.components && <p className="text-xs text-ink/60">Includes {i.components.map((c) => `${c.quantity} × ${c.name}`).join(", ")}</p>}
                    {i.freeQuantity > 0 && <p className="text-xs font-bold text-brand-red">+ {i.freeQuantity} free ({i.promoLabel})</p>}
                    {i.promoLabel && i.freeQuantity === 0 && <p className="text-xs font-bold text-brand-red">{i.promoLabel}</p>}
                    <p className="text-xs text-ink/50">{formatPKR(i.unitPrice)} each</p>
                  </div>
                  <span className="font-extrabold">{formatPKR(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 flex flex-col gap-2 border-t border-black/5 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink/60">Subtotal</dt>
                <dd className="font-bold">{formatPKR(o.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink/60">Delivery</dt>
                <dd className="font-bold">{o.fulfillment === "DELIVERY" ? formatPKR(o.deliveryFee) : "Takeaway"}</dd>
              </div>
              <div className="flex items-end justify-between pt-2">
                <dt className="font-extrabold">Total</dt>
                <dd className="display text-3xl">{formatPKR(o.total)}</dd>
              </div>
            </dl>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Customer">
            <p className="text-lg font-extrabold">{o.customerName}</p>
            <p className="text-sm text-ink/60">{displayPhone(o.phone)}</p>
            {o.customer && <p className="mt-1 text-xs text-ink/50">{o.customer.orderCount} order{o.customer.orderCount === 1 ? "" : "s"} from this number</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={telLink(o.phone)} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white">
                <PhoneIcon size={16} /> Call
              </a>
              <a
                href={whatsappLink(o.phone, `Hi ${o.customerName}, this is Jerry Bites Express about your order ${o.orderNumber}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-emerald-600 px-4 text-sm font-bold text-white"
              >
                <WhatsAppIcon size={16} /> WhatsApp
              </a>
            </div>
            {o.fulfillment === "DELIVERY" && (
              <div className="mt-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink/50">Delivery address</p>
                <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{o.address}</p>
              </div>
            )}
            {o.instructions && (
              <div className="mt-5 rounded-2xl bg-amber-500/10 p-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800">Instructions</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{o.instructions}</p>
              </div>
            )}
          </Card>

          <Card title="Branch">
            <select
              className={inputCls}
              value={o.branchId ?? ""}
              onChange={(e) => e.target.value && update(o.status, e.target.value)}
              aria-label="Assign branch"
            >
              {!o.branchId && <option value="">{o.branchName} (removed)</option>}
              {branchData?.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-ink/50">Reassign the order if another branch should prepare it.</p>
          </Card>

          <Card title="History">
            <ol className="relative flex flex-col gap-4 border-l-2 border-black/10 pl-5">
              {o.history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[27px] top-1 size-3 rounded-full bg-brand-red ring-4 ring-white" />
                  <p className="text-sm font-extrabold">{STATUS_LABEL[h.status]}</p>
                  <p className="text-xs text-ink/50">
                    {formatDateTime(h.createdAt)}
                    {h.admin ? ` · ${h.admin.name}` : " · Customer"}
                  </p>
                  {h.note && <p className="mt-1 text-sm text-ink/70">{h.note}</p>}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
