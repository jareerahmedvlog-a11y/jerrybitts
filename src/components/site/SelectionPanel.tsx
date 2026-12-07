"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { FoodImage } from "@/components/menu/FoodImage";
import { ArrowRightIcon, CheckIcon, ClocheIcon, CloseIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { formatPKR } from "@/lib/format";
import { MAX_LINE_QUANTITY } from "@/lib/pricing";
import { useExperience } from "@/state/experience";
import { useSelection } from "@/state/selection";

export function SelectionPanel() {
  const { panelOpen, setPanelOpen, quote, setQuantity, remove, count } = useSelection();
  const { mode } = useExperience();
  const dark = mode === "3d";
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!panelOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanelOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [panelOpen, setPanelOpen]);

  return (
    <div className={`fixed inset-0 z-[60] ${panelOpen ? "visible" : "invisible"}`} aria-hidden={!panelOpen}>
      <div
        className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-500 ${panelOpen ? "opacity-100" : "opacity-0"}`}
        onClick={() => setPanelOpen(false)}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="My food selection"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col shadow-2xl transition-transform duration-500 ease-[var(--ease-out-expo)] ${
          panelOpen ? "translate-x-0" : "translate-x-full"
        } ${dark ? "bg-charcoal text-cream" : "bg-paper text-ink"}`}
      >
        <div className={`flex items-center justify-between border-b px-6 py-5 ${dark ? "border-white/10" : "border-black/10"}`}>
          <div>
            <p className="eyebrow text-brand-red">Your selection</p>
            <h2 className="display mt-1 text-3xl">My food selection</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setPanelOpen(false)}
            className={`grid size-11 place-items-center rounded-full ${dark ? "bg-white/10" : "bg-ink/[0.06]"}`}
            aria-label="Close selection"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {quote.lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <span className="grid size-20 place-items-center rounded-full bg-brand-red/10 text-brand-red">
                <ClocheIcon size={36} />
              </span>
              <p className="display text-3xl">Nothing here yet</p>
              <p className="max-w-xs text-sm opacity-70">
                Tap <strong>I NEED THIS</strong> on anything that looks good and it will appear here.
              </p>
              <Link href="/menu" onClick={() => setPanelOpen(false)} className="btn-primary mt-2">
                Explore the menu
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {quote.lines.map((l) => (
                <li key={l.key} className={`flex gap-4 rounded-3xl p-3 ${dark ? "bg-white/5" : "bg-white shadow-sm ring-1 ring-black/5"}`}>
                  <FoodImage src={l.imageUrl} alt={l.name} className="size-20 shrink-0 rounded-2xl" label=" " />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="font-extrabold leading-tight">{l.name}</p>
                    {l.optionName && <p className="text-xs font-semibold opacity-60">{l.optionName}</p>}
                    {l.components && (
                      <p className="text-xs opacity-60">{l.components.map((c) => `${c.quantity} x ${c.name}`).join(", ")}</p>
                    )}
                    {l.freeQuantity > 0 && (
                      <p className="text-xs font-bold text-brand-red">+ {l.freeQuantity} free ({l.promoLabel})</p>
                    )}
                    {l.error && <p className="text-xs font-bold text-brand-red">{l.error}</p>}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <div className={`flex items-center rounded-full ${dark ? "bg-white/10" : "bg-ink/[0.06]"}`}>
                        <button
                          type="button"
                          className="grid size-9 place-items-center rounded-full"
                          onClick={() => setQuantity(l.key, l.quantity - 1)}
                          aria-label={`One less ${l.name}`}
                        >
                          <MinusIcon size={16} />
                        </button>
                        <span className="w-6 text-center text-sm font-extrabold">{l.quantity}</span>
                        <button
                          type="button"
                          className="grid size-9 place-items-center rounded-full disabled:opacity-40"
                          onClick={() => setQuantity(l.key, l.quantity + 1)}
                          disabled={l.quantity >= MAX_LINE_QUANTITY}
                          aria-label={`One more ${l.name}`}
                        >
                          <PlusIcon size={16} />
                        </button>
                      </div>
                      <span className="font-extrabold">{formatPKR(l.lineTotal)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(l.key)}
                      className="self-start text-[0.68rem] font-extrabold uppercase tracking-[0.14em] text-brand-red/90 hover:text-brand-red"
                    >
                      I don&apos;t need this
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {quote.lines.length > 0 && (
          <div className={`border-t px-6 pb-6 pt-4 ${dark ? "border-white/10" : "border-black/10"}`}>
            <div className="flex items-center justify-between text-sm">
              <span className="opacity-70">
                {count} item{count === 1 ? "" : "s"}
              </span>
              <span className="display text-3xl">{formatPKR(quote.subtotal)}</span>
            </div>
            <p className="mt-1 text-xs opacity-60">Delivery charges (if any) and final total are confirmed on the next step.</p>
            <Link
              href="/order"
              onClick={() => setPanelOpen(false)}
              className="btn-primary mt-4 w-full !text-[0.82rem]"
            >
              <CheckIcon size={18} /> I&apos;m done — complete my order <ArrowRightIcon size={18} />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
