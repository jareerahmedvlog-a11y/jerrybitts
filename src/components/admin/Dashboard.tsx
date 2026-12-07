"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";
import { useApi } from "@/lib/admin-client";
import { formatPKR, formatTime, timeAgo } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { useAdmin } from "./AdminShell";
import { Card, EmptyState, PageHeader, StatusBadge } from "./ui";

type Stats = {
  stats: {
    totalOrders: number;
    newOrders: number;
    acceptedOrders: number;
    preparingOrders: number;
    readyOrders: number;
    outForDeliveryOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalSales: number;
    todayOrders: number;
    todaySales: number;
  };
  recent: {
    id: string;
    orderNumber: string;
    customerName: string;
    total: number;
    status: OrderStatus;
    branchName: string;
    fulfillment: string;
    createdAt: string;
    _count: { items: number };
  }[];
  topItems: { name: string; quantity: number; sales: number }[];
  days: { date: string; orders: number; sales: number }[];
};

export function Dashboard() {
  const { admin } = useAdmin();
  const { data, error, reload } = useApi<Stats>("/api/admin/stats", { interval: 15000 });

  useEffect(() => {
    const onNew = () => reload(true);
    window.addEventListener("jb:new-orders", onNew);
    return () => window.removeEventListener("jb:new-orders", onNew);
  }, [reload]);

  const s = data?.stats;
  const cards: { label: string; value: string; href: string; tone?: string }[] = s
    ? [
        { label: "New orders", value: String(s.newOrders), href: "/admin/orders?status=NEW", tone: s.newOrders > 0 ? "bg-brand-red text-white" : "" },
        { label: "Today's orders", value: String(s.todayOrders), href: "/admin/orders" },
        { label: "Accepted", value: String(s.acceptedOrders), href: "/admin/orders?status=ACCEPTED" },
        { label: "Preparing", value: String(s.preparingOrders), href: "/admin/orders?status=PREPARING" },
        { label: "Completed", value: String(s.completedOrders), href: "/admin/orders?status=COMPLETED" },
        { label: "Cancelled", value: String(s.cancelledOrders), href: "/admin/orders?status=CANCELLED" },
        { label: "Total orders", value: String(s.totalOrders), href: "/admin/orders" },
        { label: "Total sales", value: formatPKR(s.totalSales), href: "/admin/orders" },
      ]
    : [];
  const maxDay = Math.max(1, ...(data?.days.map((d) => d.sales) ?? [1]));

  return (
    <>
      <PageHeader
        title={`Hello, ${admin.name.split(" ")[0]}`}
        description="Live figures from your order records. New orders appear automatically."
      />
      {error && <p className="mb-6 rounded-2xl bg-brand-red/10 p-4 text-sm font-semibold text-brand-red">{error}</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(s ? cards : Array.from({ length: 8 }, () => null)).map((c, i) =>
          c ? (
            <Link
              key={c.label}
              href={c.href}
              className={`group rounded-3xl p-5 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 ${c.tone || "bg-white"}`}
            >
              <p className={`text-xs font-extrabold uppercase tracking-[0.14em] ${c.tone ? "text-white/80" : "text-ink/50"}`}>{c.label}</p>
              <p className="display mt-3 text-4xl">{c.value}</p>
            </Link>
          ) : (
            <div key={i} className="h-28 animate-pulse rounded-3xl bg-white/70" />
          ),
        )}
      </div>
      {s && (
        <p className="mt-3 text-xs text-ink/50">
          Total sales exclude cancelled orders. Today so far: {formatPKR(s.todaySales)} · Ready: {s.readyOrders} · Out for delivery: {s.outForDeliveryOrders}
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card
          title="Latest orders"
          actions={
            <Link href="/admin/orders" className="flex items-center gap-1 text-sm font-bold text-brand-red">
              All orders <ArrowRightIcon size={14} />
            </Link>
          }
        >
          {!data ? (
            <div className="h-40 animate-pulse rounded-2xl bg-ink/5" />
          ) : data.recent.length === 0 ? (
            <EmptyState title="No orders yet">When customers confirm an order on the website, it appears here instantly.</EmptyState>
          ) : (
            <ul className="divide-y divide-black/5">
              {data.recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-4 py-3 transition hover:bg-ink/[0.02]">
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold">
                        {o.orderNumber} <span className="font-semibold text-ink/50">· {o.customerName}</span>
                      </p>
                      <p className="text-xs text-ink/50">
                        {o._count.items} item{o._count.items === 1 ? "" : "s"} · {o.branchName} · {o.fulfillment === "DELIVERY" ? "Delivery" : "Takeaway"} ·{" "}
                        {formatTime(o.createdAt)} ({timeAgo(o.createdAt)})
                      </p>
                    </div>
                    <span className="font-extrabold">{formatPKR(o.total)}</span>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="flex flex-col gap-6">
          <Card title="Last 7 days">
            {data && (
              <div className="flex h-40 items-end gap-2">
                {data.days.map((d) => (
                  <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5" title={`${d.orders} orders · ${formatPKR(d.sales)}`}>
                    <span className="text-[0.6rem] font-bold text-ink/50">{d.orders}</span>
                    <div className="w-full rounded-lg bg-brand-red/85" style={{ height: `${Math.max(4, (d.sales / maxDay) * 110)}px` }} />
                    <span className="text-[0.6rem] font-bold text-ink/50">
                      {new Intl.DateTimeFormat("en-PK", { weekday: "short", timeZone: "Asia/Karachi" }).format(new Date(d.date))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card title="Best sellers">
            {data && data.topItems.length === 0 && <p className="text-sm text-ink/50">Appears once orders come in.</p>}
            <ul className="flex flex-col gap-3">
              {data?.topItems.map((t) => (
                <li key={t.name} className="flex items-center justify-between text-sm">
                  <span className="font-bold">{t.name}</span>
                  <span className="text-ink/60">
                    {t.quantity} sold · {formatPKR(t.sales)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
