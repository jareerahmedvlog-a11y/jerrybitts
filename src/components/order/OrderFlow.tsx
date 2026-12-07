"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FoodImage } from "@/components/menu/FoodImage";
import { ArrowLeftIcon, CheckIcon, ClocheIcon, MinusIcon, PlusIcon, StoreIcon, TruckIcon } from "@/components/ui/icons";
import { formatPKR, normalizePakistaniMobile } from "@/lib/format";
import { rememberLastOrder } from "@/lib/last-order";
import { MAX_LINE_QUANTITY } from "@/lib/pricing";
import type { Fulfillment, Quote } from "@/lib/types";
import { useExperience } from "@/state/experience";
import { useSelection } from "@/state/selection";
import { useSiteData } from "@/state/site-data";

type Errors = Partial<Record<"customerName" | "phone" | "branchId" | "fulfillment" | "address" | "instructions" | "_", string>>;

const CUSTOMER_KEY = "jb_customer";
const ORDER_KEY = "jb_order_attempt";

function newKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export function OrderFlow() {
  const router = useRouter();
  const { settings, branches } = useSiteData();
  const { mode } = useExperience();
  const sel = useSelection();
  const dark = mode === "3d";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [instructions, setInstructions] = useState("");
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverQuote, setServerQuote] = useState<{ sig: string; quote: Quote } | null>(null);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const attemptKey = useRef<string>("");
  const inFlight = useRef(false);

  const orderableBranches = branches.filter((b) => b.acceptingOrders);
  const branch = orderableBranches.find((b) => b.id === sel.branchId) ?? null;
  const deliveryPossible = settings.deliveryEnabled && (!branch || branch.deliveryAvailable);
  const takeawayPossible = settings.takeawayEnabled && (!branch || branch.takeawayAvailable);
  const fulfillment: Fulfillment | null =
    sel.fulfillment === "DELIVERY" && deliveryPossible
      ? "DELIVERY"
      : sel.fulfillment === "TAKEAWAY" && takeawayPossible
        ? "TAKEAWAY"
        : null;

  // Restore contact details for this browser session.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(CUSTOMER_KEY) ?? "{}") as { name?: string; phone?: string; address?: string };
      /* eslint-disable react-hooks/set-state-in-effect -- restoring saved form values after mount */
      if (saved.name) setName(saved.name);
      if (saved.phone) setPhone(saved.phone);
      if (saved.address) setAddress(saved.address);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // ignore
    }
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name, phone, address }));
    } catch {
      // ignore
    }
  }, [name, phone, address]);

  const linesSignature = useMemo(() => JSON.stringify(sel.lines.map((l) => [l.key, l.quantity])), [sel.lines]);

  // One idempotency key per distinct selection: double clicks and retries reuse it,
  // so the same order can never be created twice.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(ORDER_KEY) ?? "null") as { sig: string; key: string } | null;
      if (saved && saved.sig === linesSignature) {
        attemptKey.current = saved.key;
        return;
      }
    } catch {
      // ignore
    }
    attemptKey.current = newKey();
    try {
      sessionStorage.setItem(ORDER_KEY, JSON.stringify({ sig: linesSignature, key: attemptKey.current }));
    } catch {
      // ignore
    }
  }, [linesSignature]);

  // Authoritative prices from the server, tagged with the selection they were computed for
  // so a quote for an older selection is never shown.
  const quoteSig = `${linesSignature}|${fulfillment ?? ""}`;
  useEffect(() => {
    if (!sel.hydrated || sel.lines.length === 0) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setChecking(true);
      try {
        const res = await fetch("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines: sel.lines, fulfillment }),
          signal: ctrl.signal,
        });
        if (res.ok) setServerQuote({ sig: quoteSig, quote: (await res.json()).quote });
      } catch {
        // network hiccup: the local estimate stays visible and the server re-checks on submit
      } finally {
        setChecking(false);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [quoteSig, fulfillment, sel.hydrated, sel.lines]);

  const liveQuote = serverQuote && serverQuote.sig === quoteSig ? serverQuote.quote : null;
  const quote = liveQuote ?? sel.quote;

  function validate(): Errors {
    const e: Errors = {};
    if (name.trim().length < 2) e.customerName = "Please enter your name.";
    if (!normalizePakistaniMobile(phone)) e.phone = "Enter a valid Pakistani mobile number, e.g. 0300 1234567.";
    if (!branch) e.branchId = "Please choose a branch.";
    if (!fulfillment) e.fulfillment = "Choose delivery or takeaway.";
    if (fulfillment === "DELIVERY" && address.trim().length < 8) e.address = "Please enter your full delivery address.";
    return e;
  }

  async function submit() {
    // State updates are async, so a ref blocks a second click in the same tick.
    if (submitting || inFlight.current) return;
    setNotice(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    if (!quote.valid) {
      setNotice(quote.errors[0] ?? "Please review your selection.");
      return;
    }
    setSubmitting(true);
    inFlight.current = true;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: sel.lines,
          customerName: name,
          phone,
          branchId: branch!.id,
          fulfillment,
          address: fulfillment === "DELIVERY" ? address : null,
          instructions,
          idempotencyKey: attemptKey.current,
          expectedTotal: liveQuote?.total,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data?.token && data?.orderNumber) rememberLastOrder(data.token, data.orderNumber);
        sel.clear();
        try {
          sessionStorage.removeItem(ORDER_KEY);
        } catch {
          // ignore
        }
        router.push(`/order/${data.token}`);
        return;
      }
      if (data?.details?.quote) setServerQuote({ sig: quoteSig, quote: data.details.quote });
      if (data?.details?.fieldErrors) setErrors(data.details.fieldErrors);
      setNotice(data?.error ?? "We couldn't place your order. Please try again.");
      setSubmitting(false);
      inFlight.current = false;
    } catch {
      setNotice("Connection problem - please check your internet and try again. Your order won't be placed twice.");
      setSubmitting(false);
      inFlight.current = false;
    }
  }

  const surface = dark ? "bg-charcoal ring-white/10" : "bg-white ring-black/5 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.3)]";
  const fieldCls = (invalid: boolean) => `field ${dark ? "!bg-white/5 !text-cream !border-white/15" : ""} ${invalid ? "!border-brand-red" : ""}`;
  const muted = dark ? "text-cream/60" : "text-ink/60";

  if (!sel.hydrated) {
    return (
      <div className="mx-auto grid max-w-[1300px] gap-8 px-4 pb-32 pt-10 sm:px-6 lg:grid-cols-[1.4fr_1fr] lg:px-10" aria-busy="true">
        <div className="flex flex-col gap-6">
          <div className={`h-16 w-2/3 animate-pulse rounded-2xl ${dark ? "bg-white/10" : "bg-ink/5"}`} />
          <div className={`h-72 animate-pulse rounded-[28px] ${dark ? "bg-white/5" : "bg-ink/5"}`} />
        </div>
        <div className={`h-64 animate-pulse rounded-[28px] ${dark ? "bg-white/5" : "bg-ink/5"}`} />
      </div>
    );
  }

  if (sel.lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 px-6 py-24 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-brand-red/10 text-brand-red">
          <ClocheIcon size={36} />
        </span>
        <h1 className="display text-5xl">Your selection is empty</h1>
        <p className={muted}>Tap “I need this” on anything that looks good, then come back here to complete your order.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/menu" className="btn-primary">
            Explore the menu
          </Link>
          <Link href="/order/track" className="btn-ghost">
            Find my order
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1300px] gap-8 px-4 pb-32 pt-10 sm:px-6 lg:grid-cols-[1.4fr_1fr] lg:px-10">
      <div className="flex flex-col gap-8">
        <div>
          <Link href="/menu" className={`inline-flex items-center gap-2 text-sm font-bold ${muted} hover:opacity-100`}>
            <ArrowLeftIcon size={16} /> Keep choosing
          </Link>
          <h1 className="display mt-4 text-5xl sm:text-6xl">Review your order</h1>
          <p className={`mt-2 ${muted}`}>Check your food, add your details, and confirm.</p>
        </div>

        {!settings.acceptingOrders && (
          <p className="rounded-2xl bg-brand-red/10 p-4 font-semibold text-brand-red">
            We&apos;re not accepting online orders right now. Please call your nearest branch.
          </p>
        )}

        <section className={`rounded-[28px] p-5 ring-1 sm:p-7 ${surface}`} aria-labelledby="step-1">
          <h2 id="step-1" className="flex items-center gap-3 text-lg font-extrabold">
            <span className="grid size-8 place-items-center rounded-full bg-brand-red text-sm text-white">1</span> Your food selection
          </h2>
          <ul className="mt-5 flex flex-col divide-y divide-current/10">
            {quote.lines.map((l) => (
              <li key={l.key} className="flex gap-4 py-4">
                <FoodImage src={l.imageUrl} alt={l.name} label=" " className="size-20 shrink-0 rounded-2xl sm:size-24" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-extrabold">{l.name}</p>
                    <p className="shrink-0 font-extrabold">{formatPKR(l.lineTotal)}</p>
                  </div>
                  {l.optionName && <p className={`text-sm ${muted}`}>{l.optionName}</p>}
                  {l.components && <p className={`text-xs ${muted}`}>Includes {l.components.map((c) => `${c.quantity} x ${c.name}`).join(", ")}</p>}
                  <p className={`text-xs ${muted}`}>
                    {formatPKR(l.unitPrice)} each
                    {l.promoLabel && <span className="ml-2 font-bold text-brand-red">· {l.promoLabel}</span>}
                  </p>
                  {l.freeQuantity > 0 && <p className="text-xs font-bold text-brand-red">+ {l.freeQuantity} free included</p>}
                  {l.error && <p className="text-sm font-bold text-brand-red">{l.error}</p>}
                  <div className="mt-2 flex items-center gap-3">
                    <div className={`flex items-center rounded-full ${dark ? "bg-white/10" : "bg-ink/[0.06]"}`}>
                      <button type="button" className="grid size-9 place-items-center" onClick={() => sel.setQuantity(l.key, l.quantity - 1)} aria-label={`One less ${l.name}`}>
                        <MinusIcon size={16} />
                      </button>
                      <span className="w-7 text-center text-sm font-extrabold">{l.quantity}</span>
                      <button
                        type="button"
                        className="grid size-9 place-items-center disabled:opacity-40"
                        onClick={() => sel.setQuantity(l.key, l.quantity + 1)}
                        disabled={l.quantity >= MAX_LINE_QUANTITY}
                        aria-label={`One more ${l.name}`}
                      >
                        <PlusIcon size={16} />
                      </button>
                    </div>
                    <button type="button" onClick={() => sel.remove(l.key)} className="text-[0.7rem] font-extrabold uppercase tracking-[0.14em] text-brand-red">
                      I don&apos;t need this
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={`rounded-[28px] p-5 ring-1 sm:p-7 ${surface}`} aria-labelledby="step-2">
          <h2 id="step-2" className="flex items-center gap-3 text-lg font-extrabold">
            <span className="grid size-8 place-items-center rounded-full bg-brand-red text-sm text-white">2</span> Your details
          </h2>
          <form
            className="mt-6 grid gap-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            noValidate
          >
            <label className="flex flex-col gap-2">
              <span className="text-sm font-bold">Your name</span>
              <input
                className={fieldCls(!!errors.customerName)}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                aria-invalid={!!errors.customerName}
                maxLength={60}
              />
              {errors.customerName && <span className="text-sm font-semibold text-brand-red">{errors.customerName}</span>}
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-bold">Mobile number</span>
              <input
                className={fieldCls(!!errors.phone)}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                autoComplete="tel"
                placeholder="03XX XXXXXXX"
                aria-invalid={!!errors.phone}
                maxLength={20}
              />
              {errors.phone && <span className="text-sm font-semibold text-brand-red">{errors.phone}</span>}
            </label>
            <label className="flex flex-col gap-2 sm:col-span-2">
              <span className="text-sm font-bold">Branch</span>
              <select
                className={fieldCls(!!errors.branchId)}
                value={branch?.id ?? ""}
                onChange={(e) => sel.setBranch(e.target.value || null)}
                aria-invalid={!!errors.branchId}
              >
                <option value="">Choose a branch…</option>
                {orderableBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              {branch && <span className={`text-xs ${muted}`}>{branch.address}</span>}
              {errors.branchId && <span className="text-sm font-semibold text-brand-red">{errors.branchId}</span>}
            </label>
            <fieldset className="flex flex-col gap-2 sm:col-span-2">
              <legend className="mb-2 text-sm font-bold">Delivery or takeaway?</legend>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["DELIVERY", "Delivery", deliveryPossible, <TruckIcon key="t" size={20} />],
                    ["TAKEAWAY", "Takeaway", takeawayPossible, <StoreIcon key="s" size={20} />],
                  ] as const
                ).map(([value, label, possible, icon]) => (
                  <button
                    key={value}
                    type="button"
                    disabled={!possible}
                    onClick={() => sel.setFulfillment(value)}
                    aria-pressed={fulfillment === value}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-4 font-extrabold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      fulfillment === value
                        ? "border-brand-red bg-brand-red text-white"
                        : dark
                          ? "border-white/15 hover:border-white/40"
                          : "border-black/10 hover:border-black/30"
                    }`}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>
              {errors.fulfillment && <span className="text-sm font-semibold text-brand-red">{errors.fulfillment}</span>}
            </fieldset>
            {fulfillment === "DELIVERY" && (
              <label className="flex flex-col gap-2 sm:col-span-2">
                <span className="text-sm font-bold">Delivery address</span>
                <textarea
                  className={`${fieldCls(!!errors.address)} min-h-24`}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  autoComplete="street-address"
                  placeholder="House / flat, street, block, area, nearest landmark"
                  aria-invalid={!!errors.address}
                  maxLength={300}
                />
                {settings.deliveryNote && <span className={`text-xs ${muted}`}>{settings.deliveryNote}</span>}
                {errors.address && <span className="text-sm font-semibold text-brand-red">{errors.address}</span>}
              </label>
            )}
            <label className="flex flex-col gap-2 sm:col-span-2">
              <span className="text-sm font-bold">
                Anything we should know? <span className={`font-normal ${muted}`}>(optional)</span>
              </span>
              <textarea
                className={`${fieldCls(false)} min-h-20`}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. extra sauce, no onions, call on arrival"
                maxLength={500}
              />
            </label>
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </label>
            </div>
            <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
          </form>
        </section>
      </div>

      <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
        <div className={`rounded-[28px] p-6 ring-1 sm:p-7 ${surface}`}>
          <h2 className="display text-3xl">Order summary</h2>
          <dl className="mt-5 flex flex-col gap-3 text-sm">
            <div className="flex justify-between">
              <dt className={muted}>Subtotal ({quote.itemCount} item{quote.itemCount === 1 ? "" : "s"})</dt>
              <dd className="font-bold">{formatPKR(quote.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className={muted}>Delivery</dt>
              <dd className="font-bold">
                {fulfillment === "DELIVERY" ? formatPKR(quote.deliveryFee) : fulfillment === "TAKEAWAY" ? "Takeaway" : "—"}
              </dd>
            </div>
            <div className="mt-2 flex items-end justify-between border-t border-current/10 pt-4">
              <dt className="font-extrabold">Total</dt>
              <dd className="display text-4xl">{formatPKR(quote.total)}</dd>
            </div>
          </dl>
          <p className={`mt-2 text-xs ${muted}`}>
            {checking ? "Checking latest prices…" : liveQuote ? "Prices confirmed with the restaurant's live menu." : "Estimated - confirming latest prices…"}
          </p>
          {quote.errors.length > 0 && (
            <ul className="mt-4 flex flex-col gap-1 rounded-2xl bg-brand-red/10 p-4 text-sm font-semibold text-brand-red">
              {quote.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          {notice && <p className="mt-4 rounded-2xl bg-brand-red/10 p-4 text-sm font-semibold text-brand-red" role="alert">{notice}</p>}
          <button
            type="button"
            onClick={submit}
            disabled={submitting || !settings.acceptingOrders || !sel.hydrated}
            className="btn-primary mt-6 w-full !py-5 !text-base"
          >
            {submitting ? (
              <>
                <span className="size-5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> Placing your order…
              </>
            ) : (
              <>
                <CheckIcon size={20} /> Confirm my order
              </>
            )}
          </button>
          <p className={`mt-3 text-center text-xs ${muted}`}>No online payment needed. The branch confirms your order once it&apos;s accepted.</p>
        </div>
      </aside>
    </div>
  );
}
