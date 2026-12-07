"use client";

import { useState } from "react";
import { formatPKR } from "@/lib/format";
import { productDisplayPrice } from "@/lib/pricing";
import type { MenuProduct } from "@/lib/types";
import { useSelection } from "@/state/selection";
import { CheckIcon, SparkIcon, TagIcon } from "@/components/ui/icons";
import { FoodImage } from "./FoodImage";
import { NeedButtons } from "./NeedButtons";
import { PriceTag } from "./PriceTag";

export function OptionPicker({
  product,
  value,
  onChange,
  tone = "light",
}: {
  product: MenuProduct;
  value: string | null;
  onChange: (id: string) => void;
  tone?: "light" | "dark";
}) {
  const { keyFor, quantityOf } = useSelection();
  if (product.options.length === 0) return null;
  return (
    <fieldset className="grid gap-2">
      <legend className="eyebrow mb-2 opacity-60">Choose an option</legend>
      {product.options.map((o) => {
        const active = o.id === value;
        const inSel = quantityOf(keyFor({ kind: "product", id: product.id, optionId: o.id }));
        return (
          <label
            key={o.id}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
              active
                ? "border-brand-blue bg-brand-blue/10"
                : tone === "dark"
                  ? "border-white/15 hover:border-white/35"
                  : "border-black/10 hover:border-black/30"
            }`}
          >
            <span className="flex items-center gap-3">
              <input
                type="radio"
                name={`opt-${product.id}`}
                className="size-4 accent-[var(--color-brand-blue)]"
                checked={active}
                onChange={() => onChange(o.id)}
              />
              <span>
                <span className="block text-sm font-bold">{o.name}</span>
                {o.description && <span className="block text-xs opacity-60">{o.description}</span>}
              </span>
            </span>
            <span className="flex items-center gap-2">
              {inSel > 0 && (
                <span className="chip bg-brand-blue text-white">
                  <CheckIcon size={12} /> {inSel}
                </span>
              )}
              <span className="display text-xl">{formatPKR(o.price)}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

export function ProductBadges({ product }: { product: MenuProduct }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {product.bogo && (
        <span className="chip bg-brand-red text-white">
          <SparkIcon size={12} /> {product.bogo.badge ?? "Buy 1 Get 1 Free"}
        </span>
      )}
      {product.promoPrice != null && (
        <span className="chip bg-brand-red text-white">
          <TagIcon size={12} /> {product.promoLabel ?? "Promo"}
        </span>
      )}
      {product.badge && <span className="chip bg-ink/85 text-cream backdrop-blur">{product.badge}</span>}
      {product.featured && <span className="chip bg-white/90 text-ink">Signature</span>}
    </div>
  );
}

export function ProductCard({ product, priority = false }: { product: MenuProduct; priority?: boolean }) {
  const [optionId, setOptionId] = useState<string | null>(product.options[0]?.id ?? null);
  const { keyFor, quantityOf, isSkipped } = useSelection();
  const key = keyFor({ kind: "product", id: product.id, optionId });
  const selected = quantityOf(key) > 0;
  const skipped = !selected && isSkipped(key);
  const display = productDisplayPrice(product);

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_1px_0_rgba(0,0,0,0.04),0_20px_50px_-30px_rgba(0,0,0,0.35)] ring-1 transition duration-500 ${
        selected ? "ring-2 ring-brand-blue" : "ring-black/5"
      } ${skipped ? "opacity-55 saturate-50" : ""}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <FoodImage
          src={product.imageUrl}
          alt={product.name}
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="size-full transition duration-700 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <ProductBadges product={product} />
        </div>
        {!product.available && (
          <div className="absolute inset-0 grid place-items-center bg-ink/55 backdrop-blur-[2px]">
            <span className="chip bg-white text-ink">Sold out today</span>
          </div>
        )}
        {selected && (
          <span className="absolute bottom-4 left-4 chip animate-fade-up bg-brand-blue text-white">
            <CheckIcon size={12} /> In your selection
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 className="display text-[1.7rem] leading-[0.95]">{product.name}</h3>
          {display && product.options.length === 0 && (
            <PriceTag price={display.price} regular={display.regular} className="shrink-0 text-brand-red" />
          )}
        </div>
        {product.description && <p className="text-sm leading-relaxed text-ink/70">{product.description}</p>}
        {product.dealNote && <p className="text-sm font-semibold text-brand-red">{product.dealNote}</p>}
        {product.bogo && (
          <p className="text-sm font-semibold text-brand-red">
            Order 1, get {product.bogo.freeQuantity} free - applied automatically.
          </p>
        )}
        {product.ingredients.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Ingredients">
            {product.ingredients.slice(0, 5).map((i) => (
              <li key={i} className="rounded-full bg-cream px-2.5 py-1 text-[0.7rem] font-semibold text-ink/70">
                {i}
              </li>
            ))}
          </ul>
        )}
        <OptionPicker product={product} value={optionId} onChange={setOptionId} />
        <div className="mt-auto pt-2">
          {product.sellable ? (
            <NeedButtons
              target={{ kind: "product", id: product.id, optionId, name: product.name }}
              disabled={!product.available}
            />
          ) : (
            <p className="rounded-2xl bg-cream px-4 py-3 text-sm font-semibold text-ink/70">
              Available in our deals below.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
