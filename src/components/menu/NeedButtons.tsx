"use client";

import { CheckIcon, CloseIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { MAX_LINE_QUANTITY } from "@/lib/pricing";
import { useSelection, type NeedTarget } from "@/state/selection";

/**
 * The brand's selection control: "I NEED THIS" / "I DON'T NEED THIS".
 * - Not selected: I NEED THIS adds it; I DON'T NEED THIS marks it as skipped (and can be undone).
 * - Selected: a quantity stepper appears; I DON'T NEED THIS removes it.
 */
export function NeedButtons({
  target,
  disabled = false,
  disabledLabel = "Sold out",
  tone = "light",
  size = "md",
  stacked = false,
  onDontNeedUnselected,
  className = "",
}: {
  target: NeedTarget;
  disabled?: boolean;
  disabledLabel?: string;
  tone?: "light" | "dark";
  size?: "md" | "lg";
  stacked?: boolean;
  /** Optional extra behaviour when the visitor says no to something they had not selected (e.g. scroll on). */
  onDontNeedUnselected?: () => void;
  className?: string;
}) {
  const { keyFor, quantityOf, isSkipped, need, dontNeed, setQuantity, hydrated } = useSelection();
  const key = keyFor(target);
  const qty = quantityOf(key);
  const selected = qty > 0;
  const skipped = !selected && isSkipped(key);
  const big = size === "lg";

  return (
    <div
      className={`flex ${stacked ? "flex-col items-stretch" : "flex-wrap items-center"} gap-2.5 ${className}`}
      data-selected={selected}
    >
      {selected ? (
        <div
          className="btn-need !px-2 animate-pop"
          data-selected="true"
          role="group"
          aria-label={`${target.name} quantity`}
          key={`sel-${key}`}
        >
          <button
            type="button"
            onClick={() => setQuantity(key, qty - 1)}
            className="grid size-8 place-items-center rounded-full bg-white/15 transition hover:bg-white/25"
            aria-label={qty === 1 ? `Remove ${target.name}` : `One less ${target.name}`}
          >
            <MinusIcon size={16} />
          </button>
          <span className="flex min-w-[7.5rem] items-center justify-center gap-1.5 px-1">
            <CheckIcon size={16} />
            <span aria-live="polite">{qty} in selection</span>
          </span>
          <button
            type="button"
            onClick={() => setQuantity(key, qty + 1)}
            disabled={qty >= MAX_LINE_QUANTITY}
            className="grid size-8 place-items-center rounded-full bg-white/15 transition hover:bg-white/25 disabled:opacity-40"
            aria-label={`One more ${target.name}`}
          >
            <PlusIcon size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={`btn-need ${big ? "!px-7 !py-4 !text-sm" : ""}`}
          disabled={disabled || !hydrated}
          onClick={() => need(target)}
        >
          {disabled ? disabledLabel : "I need this"}
        </button>
      )}
      <button
        type="button"
        className={`btn-dont ${tone === "dark" ? "text-cream" : "text-ink"} ${big ? "!px-6 !py-4" : ""}`}
        data-active={skipped || undefined}
        aria-pressed={skipped}
        disabled={!hydrated}
        onClick={() => {
          if (!selected) onDontNeedUnselected?.();
          dontNeed(target);
        }}
      >
        {skipped ? (
          <>
            <CloseIcon size={14} /> Skipped
          </>
        ) : (
          "I don't need this"
        )}
      </button>
    </div>
  );
}
