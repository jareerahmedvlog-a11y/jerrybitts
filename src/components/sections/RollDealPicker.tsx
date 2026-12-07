"use client";

import { useMemo, useState } from "react";
import { NeedButtons } from "@/components/menu/NeedButtons";
import { CheckIcon } from "@/components/ui/icons";
import { formatPKR } from "@/lib/format";
import { dealsForProduct, productDisplayPrice } from "@/lib/pricing";
import type { MenuProduct } from "@/lib/types";
import { useSelection, type NeedTarget } from "@/state/selection";
import { useSiteData } from "@/state/site-data";

type Choice = { id: string; label: string; sub: string | null; price: number; regular: number | null; target: NeedTarget; available: boolean };

/** Lets the customer pick the single roll or any bundle deal that contains it (2 rolls, squad deal, ...). */
export function useProductChoices(product: MenuProduct | undefined): Choice[] {
  const { menu } = useSiteData();
  return useMemo(() => {
    if (!product) return [];
    const list: Choice[] = [];
    if (product.sellable && product.options.length === 0) {
      const p = productDisplayPrice(product);
      if (p) {
        list.push({
          id: `p-${product.id}`,
          label: `1 ${product.name}`,
          sub: product.promoLabel ?? product.badge,
          price: p.price,
          regular: p.regular,
          target: { kind: "product", id: product.id, name: product.name },
          available: product.available,
        });
      }
    }
    for (const o of product.options) {
      list.push({
        id: `o-${o.id}`,
        label: o.name,
        sub: o.description,
        price: o.price,
        regular: null,
        target: { kind: "product", id: product.id, optionId: o.id, name: `${product.name} (${o.name})` },
        available: product.available,
      });
    }
    for (const d of dealsForProduct(menu, product.id)) {
      if (d.price == null) continue;
      list.push({
        id: `d-${d.id}`,
        label: d.title,
        sub: d.badge,
        price: d.price,
        regular: d.compareAtPrice,
        target: { kind: "deal", id: d.id, name: d.title },
        available: d.available,
      });
    }
    return list;
  }, [menu, product]);
}

export function RollDealPicker({
  product,
  tone = "dark",
  onDontNeedUnselected,
}: {
  product: MenuProduct | undefined;
  tone?: "light" | "dark";
  onDontNeedUnselected?: () => void;
}) {
  const choices = useProductChoices(product);
  const [choiceId, setChoiceId] = useState<string | null>(null);
  const { keyFor, quantityOf } = useSelection();
  const active = choices.find((c) => c.id === choiceId) ?? choices[0];
  if (!product || !active) return null;
  const dark = tone === "dark";

  return (
    <div className="flex w-full flex-col gap-4">
      <div role="radiogroup" aria-label={`${product.name} deals`} className="grid gap-2 sm:grid-cols-3">
        {choices.map((c) => {
          const on = c.id === active.id;
          const inSel = quantityOf(keyFor(c.target));
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setChoiceId(c.id)}
              className={`relative flex flex-col items-start gap-1 rounded-2xl border px-4 py-3 text-left transition ${
                on
                  ? "border-brand-red bg-brand-red/15"
                  : dark
                    ? "border-white/15 bg-white/[0.03] hover:border-white/40"
                    : "border-black/10 bg-white hover:border-black/30"
              }`}
            >
              <span className="text-sm font-extrabold leading-tight">{c.label}</span>
              <span className="display text-2xl">{formatPKR(c.price)}</span>
              {c.sub && <span className="text-[0.65rem] font-bold uppercase tracking-widest opacity-60">{c.sub}</span>}
              {inSel > 0 && (
                <span className="absolute right-2 top-2 chip bg-brand-blue !px-2 text-white">
                  <CheckIcon size={11} />
                  {inSel}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <NeedButtons
        target={active.target}
        disabled={!active.available}
        tone={tone}
        size="lg"
        onDontNeedUnselected={onDontNeedUnselected}
      />
    </div>
  );
}
