"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/ui/icons";
import { useApi } from "@/lib/admin-client";
import { displayPhone, formatDateTime, formatPKR, ORDER_STATUSES, STATUS_LABEL, timeAgo } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { Button, Card, EmptyState, inputCls, PageHeader, StatusBadge } from "./ui";

type OrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  branchName: string;
  fulfillment: "DELIVERY" | "TAKEAWAY";
  total: number;
  status: OrderStatus;
  createdAt: string;
  acknowledgedAt: string | null;
  items: { name: string; optionName: string | null; quantity: number; freeQuantity: number }[];
};

export function OrdersList() {
  const router = useRouter();
  const params = useSearchParams();
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [branchId, setBranchId] = useState(params.get("branchId") ?? "");
  const [from, setFrom] = useState(params.get("from") ?? "");
  const [to, setTo] = useState(params.get("to") ?? "");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [qInput, setQInput] = useState(q);
  const [page, setPage] = useState(1);

  const { data: branchData } = useApi<{ branches: { id: string; name: string }[] }>("/api/admin/branches");

  const query = useMemo(() => {
    const sp = new URLSearchParams();
    if (status) sp.set("status", status);
    if (branchId) sp.set("branchId", branchId);
    if (from) sp.set("from", from);
    if (to) sp.set("to", to);
    if (q) sp.set("q", q);
    sp.set("page", String(page));
    return sp.toString();
  }, [status, branchId, from, to, q, page]);

  const { data, loading, reload } = useApi<{ total: number; page: number; pageSize: number; orders: OrderRow[] }>(`/api/admin/orders?${query}`, {
    interval: 5000,
  });

  useEffect(() => {
    const sp = new URLSearchParams(query);
    sp.delete("page");
    router.replace(`/admin/orders${sp.toString() ? `?${sp}` : ""}`, { scroll: false });
  }, [query, router]);

  useEffect(() => {
    const onNew = () => reload(true);
    window.addEventListener("jb:new-orders", onNew);
    return () => window.removeEventListener("jb:new-orders", onNew);
  }, [reload]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const tabs = [
    { value: "", label: "All" },
    { value: "ACTIVE", label: "Active" },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
  ];

  return (
    <>
      <PageHeader title="Orders" description="Every order placed on the website. This list refreshes every few seconds." />
      <div className="scrollbar-none -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => {
              setStatus(t.value);
              setPage(1);
            }}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${
              status === t.value ? "bg-ink text-white" : "bg-white text-ink/70 ring-1 ring-black/5 hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Card className="mb-6">
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            setQ(qInput.trim());
            setPage(1);
          }}
        >
          <label className="relative">
            <span className="sr-only">Search</span>
            <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
            <input className={`${inputCls} !pl-10`} placeholder="Order number, customer name or phone" value={qInput} onChange={(e) => setQInput(e.target.value)} />
          </label>
          <select className={inputCls} value={branchId} onChange={(e) => { setBranchId(e.target.value); setPage(1); }} aria-label="Branch">
            <option value="">All branches</option>
            {branchData?.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <input className={inputCls} type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="From date" />
          <input className={inputCls} type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="To date" />
          <div className="flex gap-2">
            <Button type="submit">Search</Button>
            {(q || branchId || from || to || status) && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setQ("");
                  setQInput("");
                  setBranchId("");
                  setFrom("");
                  setTo("");
                  setStatus("");
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </form>
      </Card>

      {!data && loading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-white/70" />
      ) : !data || data.orders.length === 0 ? (
        <EmptyState title="No orders match these filters" />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 lg:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-ink/[0.03] text-xs uppercase tracking-wider text-ink/50">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Items</th>
                  <th className="px-3 py-3">Total</th>
                  <th className="px-3 py-3">Branch</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Placed</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {data.orders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => router.push(`/admin/orders/${o.id}`)}
                    className={`cursor-pointer transition hover:bg-ink/[0.02] ${o.status === "NEW" ? "bg-brand-red/[0.06]" : ""}`}
                  >
                    <td className="px-5 py-4">
                      <Link href={`/admin/orders/${o.id}`} className="font-extrabold" onClick={(e) => e.stopPropagation()}>
                        {o.orderNumber}
                      </Link>
                      {o.status === "NEW" && !o.acknowledgedAt && <span className="ml-2 chip bg-brand-red !py-0.5 text-white">Unseen</span>}
                    </td>
                    <td className="px-3 py-4">
                      <p className="font-bold">{o.customerName}</p>
                      <p className="text-xs text-ink/50">{displayPhone(o.phone)}</p>
                    </td>
                    <td className="max-w-[16rem] px-3 py-4 text-xs text-ink/70">
                      {o.items.map((i) => `${i.quantity}× ${i.name}${i.optionName ? ` (${i.optionName})` : ""}${i.freeQuantity ? ` +${i.freeQuantity} free` : ""}`).join(", ")}
                    </td>
                    <td className="px-3 py-4 font-extrabold">{formatPKR(o.total)}</td>
                    <td className="px-3 py-4 text-xs">{o.branchName}</td>
                    <td className="px-3 py-4 text-xs">{o.fulfillment === "DELIVERY" ? "Delivery" : "Takeaway"}</td>
                    <td className="px-3 py-4 text-xs text-ink/60">
                      {formatDateTime(o.createdAt)}
                      <br />
                      {timeAgo(o.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="flex flex-col gap-3 lg:hidden">
            {data.orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className={`block rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5 ${o.status === "NEW" ? "!ring-2 !ring-brand-red" : ""}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold">{o.orderNumber}</p>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-1 text-sm font-bold">
                    {o.customerName} · <span className="font-semibold text-ink/60">{displayPhone(o.phone)}</span>
                  </p>
                  <p className="mt-1 text-xs text-ink/60">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-xs text-ink/50">
                      {o.branchName} · {o.fulfillment === "DELIVERY" ? "Delivery" : "Takeaway"} · {timeAgo(o.createdAt)}
                    </span>
                    <span className="font-extrabold">{formatPKR(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-ink/60">
              {data.total} order{data.total === 1 ? "" : "s"}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="px-2 font-bold">
                {page} / {pages}
              </span>
              <Button variant="secondary" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
