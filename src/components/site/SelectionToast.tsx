"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRightIcon, CheckIcon, ClocheIcon, CloseIcon } from "@/components/ui/icons";
import { formatPKR } from "@/lib/format";
import { useExperience } from "@/state/experience";
import { useSelection } from "@/state/selection";

/** Confirmation toast plus a compact selection bar that stays reachable on phones. */
export function SelectionToast() {
  const { toast, count, quote, setPanelOpen, hydrated } = useSelection();
  const { notice, dismissNotice } = useExperience();
  const pathname = usePathname();
  const onOrderPage = pathname.startsWith("/order");

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[55] flex justify-center px-4 sm:bottom-8" aria-live="polite">
        {toast && (
          <div
            key={toast.id}
            className={`pointer-events-none flex animate-fade-up items-center gap-3 rounded-full px-5 py-3 text-sm font-bold shadow-2xl ${
              toast.tone === "added" ? "bg-ink text-white" : toast.tone === "removed" ? "bg-white text-ink ring-1 ring-black/10" : "bg-graphite text-white"
            }`}
          >
            <span className={`grid size-6 place-items-center rounded-full ${toast.tone === "added" ? "bg-brand-red" : toast.tone === "removed" ? "bg-ink/10" : "bg-brand-blue"}`}>
              {toast.tone === "removed" ? <CloseIcon size={14} /> : <CheckIcon size={14} />}
            </span>
            {toast.message}
          </div>
        )}
      </div>

      {notice && (
        <div className="fixed inset-x-0 top-20 z-[55] flex justify-center px-4">
          <div className="flex max-w-xl animate-fade-up items-start gap-3 rounded-2xl bg-white px-5 py-4 text-sm text-ink shadow-2xl ring-1 ring-black/10">
            <p>{notice}</p>
            <button type="button" onClick={dismissNotice} aria-label="Dismiss" className="shrink-0 opacity-60 hover:opacity-100">
              <CloseIcon size={18} />
            </button>
          </div>
        </div>
      )}

      {hydrated && count > 0 && !onOrderPage && (
        <div className="fixed inset-x-0 bottom-0 z-[45] p-3 sm:hidden">
          <div className="flex items-center gap-2 rounded-full bg-ink p-1.5 pl-2 text-white shadow-[0_20px_50px_-10px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
            <button type="button" onClick={() => setPanelOpen(true)} className="flex flex-1 items-center gap-2.5 text-left">
              <span className="grid size-10 place-items-center rounded-full bg-brand-red">
                <ClocheIcon size={20} />
              </span>
              <span className="leading-tight">
                <span className="block text-[0.6rem] font-extrabold uppercase tracking-[0.18em] opacity-70">My selection · {count}</span>
                <span className="block text-sm font-extrabold">{formatPKR(quote.subtotal)}</span>
              </span>
            </button>
            <Link href="/order" className="flex items-center gap-1.5 rounded-full bg-brand-red px-4 py-3 text-[0.7rem] font-extrabold uppercase tracking-[0.1em]">
              I&apos;m done <ArrowRightIcon size={16} />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
