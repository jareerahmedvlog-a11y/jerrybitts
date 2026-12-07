"use client";

import { formatDateTime, formatPKR } from "@/lib/format";
import type { MenuDeal } from "@/lib/types";
import { useSelection } from "@/state/selection";
import { useSiteData } from "@/state/site-data";
import { CheckIcon, SparkIcon } from "@/components/ui/icons";
import { FoodImage } from "./FoodImage";
import { NeedButtons } from "./NeedButtons";
import { PriceTag } from "./PriceTag";

export function dealTarget(deal: MenuDeal) {
  // BOGO deals are applied automatically to the product line, so selecting the
  // deal selects the product itself.
  return deal.type === "BOGO"
    ? { kind: "product" as const, id: deal.items[0].productId, optionId: null, name: deal.items[0].name }
    : { kind: "deal" as const, id: deal.id, optionId: null, name: deal.title };
}

export function DealCard({ deal, tone = "light" }: { deal: MenuDeal; tone?: "light" | "dark" }) {
  const { keyFor, quantityOf, isSkipped } = useSelection();
  const { productById } = useSiteData();
  const target = dealTarget(deal);
  const key = keyFor(target);
  const selected = quantityOf(key) > 0;
  const skipped = !selected && isSkipped(key);
  const bogoProduct = deal.type === "BOGO" ? productById.get(deal.items[0].productId) : null;
  const bogoNeedsOption = Boolean(bogoProduct && bogoProduct.options.length > 0);
  const dark = tone === "dark";

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-[28px] ring-1 transition duration-500 ${
        dark ? "bg-charcoal text-cream" : "bg-white text-ink shadow-[0_20px_50px_-30px_rgba(0,0,0,0.35)]"
      } ${selected ? "ring-2 ring-brand-blue" : dark ? "ring-white/10" : "ring-black/5"} ${skipped ? "opacity-55" : ""}`}
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <FoodImage
          src={deal.imageUrl}
          alt={deal.title}
          sizes="(min-width: 1024px) 33vw, 100vw"
          className="size-full transition duration-700 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          {deal.badge && (
            <span className="chip bg-brand-red text-white">
              <SparkIcon size={12} /> {deal.badge}
            </span>
          )}
          {deal.featured && <span className="chip bg-white/90 text-ink">Featured</span>}
        </div>
        <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white">
          <h3 className="display text-3xl leading-[0.95] drop-shadow">{deal.title}</h3>
          {deal.price != null && (
            <PriceTag price={deal.price} regular={deal.compareAtPrice} className="shrink-0" />
          )}
        </div>
        {selected && (
          <span className="absolute right-4 top-4 chip bg-brand-blue text-white">
            <CheckIcon size={12} /> Selected
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        {deal.description && <p className={`text-sm leading-relaxed ${dark ? "text-cream/70" : "text-ink/70"}`}>{deal.description}</p>}
        <ul className="flex flex-wrap gap-2">
          {deal.items.map((i) => (
            <li
              key={i.productId}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${dark ? "bg-white/10" : "bg-cream"}`}
            >
              {deal.type === "BOGO" ? `${deal.buyQuantity} + ${deal.freeQuantity} free` : `${i.quantity} x`} {i.name}
            </li>
          ))}
        </ul>
        {deal.compareAtPrice != null && deal.price != null && (
          <p className="text-sm font-bold text-brand-red">You save {formatPKR(deal.compareAtPrice - deal.price)}</p>
        )}
        {deal.endsAt && (
          <p className={`text-xs font-semibold ${dark ? "text-cream/50" : "text-ink/50"}`}>Offer ends {formatDateTime(deal.endsAt)}</p>
        )}
        <div className="mt-auto pt-1">
          {bogoNeedsOption ? (
            <a href={`/menu#${bogoProduct!.slug}`} className="btn-ghost w-full">
              Choose an option on the menu
            </a>
          ) : (
            <NeedButtons target={target} disabled={!deal.available} tone={tone} />
          )}
        </div>
      </div>
    </article>
  );
}
