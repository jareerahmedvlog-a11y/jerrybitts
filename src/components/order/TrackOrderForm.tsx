"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRightIcon, ClocheIcon, SearchIcon } from "@/components/ui/icons";
import { formatDateTime, formatPKR, STATUS_CUSTOMER_LABEL } from "@/lib/format";
import { readLastOrder, rememberLastOrder } from "@/lib/last-order";
import type { OrderStatus } from "@/lib/types";
import { useExperience } from "@/state/experience";

type FoundOrder = {
  orderNumber: string;
  token: string;
  status: OrderStatus;
  branchName: string;
  fulfillment: "DELIVERY" | "TAKEAWAY";
  total: number;
  createdAt: string;
};

export function TrackOrderForm() {
  const router = useRouter();
  const { mode } = useExperience();
  const dark = mode === "3d";
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<FoundOrder[] | null>(null);
  const [last, setLast] = useState<ReturnType<typeof readLastOrder>>(null);

  useEffect(() => {
    setLast(readLastOrder());
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResults(null);
    const q = query.trim();
    if (q.length < 3) {
      setError("Enter your order number or mobile number.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? "We could not find that order.");
        return;
      }
      const orders = (data.orders ?? []) as FoundOrder[];
      if (orders.length === 1) {
        rememberLastOrder(orders[0].token, orders[0].orderNumber);
        router.push(`/order/${orders[0].token}`);
        return;
      }
      setResults(orders);
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const muted = dark ? "text-cream/60" : "text-ink/60";
  const surface = dark ? "bg-charcoal ring-white/10" : "bg-white ring-black/5 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.3)]";
  const field = `field ${dark ? "!bg-white/5 !text-cream !border-white/15" : ""}`;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-5 pb-28 pt-10">
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-red/10 text-brand-red">
          <SearchIcon size={28} />
        </span>
        <h1 className="display mt-5 text-5xl sm:text-6xl">Find your order</h1>
        <p className={`mx-auto mt-3 max-w-md text-base ${muted}`}>
          Left the page? Enter your <strong>order number</strong> or the <strong>mobile number</strong> you used when ordering.
        </p>
      </div>

      {last && (
        <Link
          href={`/order/${last.token}`}
          className={`flex items-center gap-4 rounded-[24px] p-4 ring-1 transition hover:ring-brand-red/40 ${surface}`}
        >
          <span className="grid size-12 place-items-center rounded-full bg-brand-red text-white">
            <ClocheIcon size={22} />
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span className="block text-[0.65rem] font-extrabold uppercase tracking-[0.18em] opacity-50">Your last order</span>
            <span className="block truncate text-lg font-extrabold">{last.orderNumber}</span>
          </span>
          <ArrowRightIcon size={18} className="opacity-50" />
        </Link>
      )}

      <form onSubmit={submit} className={`rounded-[28px] p-6 ring-1 sm:p-8 ${surface}`}>
        <label className="block text-left">
          <span className="eyebrow opacity-50">Order number or mobile</span>
          <input
            className={`${field} mt-2`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="JB-261207-0001 or 0300 1234567"
            autoComplete="tel"
            inputMode="text"
            aria-invalid={!!error}
          />
        </label>
        {error && (
          <p className="mt-3 text-sm font-semibold text-brand-red" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary mt-5 w-full" disabled={loading}>
          {loading ? "Searching…" : "Show my order"}
        </button>
        <p className={`mt-4 text-center text-xs ${muted}`}>
          Tip: keep a screenshot of your order number after you confirm.
        </p>
      </form>

      {results && results.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className={`text-sm font-bold ${muted}`}>{results.length} orders found for this number</p>
          <ul className="flex flex-col gap-3">
            {results.map((o) => (
              <li key={o.token}>
                <Link
                  href={`/order/${o.token}`}
                  onClick={() => rememberLastOrder(o.token, o.orderNumber)}
                  className={`flex items-center gap-4 rounded-[22px] p-4 ring-1 transition hover:ring-brand-red/40 ${surface}`}
                >
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block font-extrabold text-brand-red">{o.orderNumber}</span>
                    <span className={`mt-1 block text-sm ${muted}`}>
                      {STATUS_CUSTOMER_LABEL[o.status]} · {o.branchName}
                    </span>
                    <span className={`mt-0.5 block text-xs ${muted}`}>{formatDateTime(o.createdAt)}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-extrabold">{formatPKR(o.total)}</span>
                    <span className={`mt-1 inline-flex items-center gap-1 text-xs font-bold text-brand-red`}>
                      Open <ArrowRightIcon size={14} />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
