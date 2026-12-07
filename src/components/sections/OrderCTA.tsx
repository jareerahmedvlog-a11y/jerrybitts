"use client";

import Link from "next/link";
import { ArrowRightIcon, CheckIcon, ClocheIcon } from "@/components/ui/icons";
import { formatPKR } from "@/lib/format";
import { useSelection } from "@/state/selection";

export function OrderCTA({ tone = "dark" }: { tone?: "light" | "dark" }) {
  const { count, quote, setPanelOpen, hydrated } = useSelection();
  const dark = tone === "dark";
  return (
    <section
      className={`relative overflow-hidden ${dark ? "bg-ink text-cream" : "bg-cream text-ink"}`}
      aria-labelledby="order-cta-title"
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 size-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-red/20 blur-[140px]" />
      </div>
      <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 py-28 text-center sm:py-36">
        <span className="grid size-16 place-items-center rounded-full bg-brand-red text-white shadow-[0_20px_60px_-15px_rgba(215,38,46,0.8)]">
          <ClocheIcon size={30} />
        </span>
        <h2 id="order-cta-title" className="display text-5xl sm:text-7xl lg:text-8xl">
          Ready for something delicious?
        </h2>
        <p className={`max-w-xl text-lg ${dark ? "text-cream/70" : "text-ink/70"}`}>
          Your favourites are almost ready. Complete your order and let us take care of the rest.
        </p>
        {hydrated && count > 0 ? (
          <div className="flex flex-col items-center gap-4">
            <button type="button" onClick={() => setPanelOpen(true)} className={`text-sm font-bold underline-offset-4 hover:underline ${dark ? "text-cream/70" : "text-ink/70"}`}>
              {count} item{count === 1 ? "" : "s"} in your selection · {formatPKR(quote.subtotal)}
            </button>
            <Link href="/order" className="btn-primary !px-8 !py-5 !text-base">
              <CheckIcon size={20} /> I&apos;m done — complete my order <ArrowRightIcon size={20} />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <Link href="/menu" className="btn-primary !px-8 !py-5 !text-base">
              Start choosing <ArrowRightIcon size={20} />
            </Link>
            <p className={`text-sm ${dark ? "text-cream/50" : "text-ink/50"}`}>Tap “I need this” on anything you like first.</p>
          </div>
        )}
      </div>
    </section>
  );
}
