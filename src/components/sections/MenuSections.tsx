"use client";

import { useEffect, useState } from "react";
import { DealCard } from "@/components/menu/DealCard";
import { ProductCard } from "@/components/menu/ProductCard";
import type { MenuCategory, MenuDeal, MenuProduct } from "@/lib/types";
import { useSiteData } from "@/state/site-data";

export type CategoryBlock = { category: MenuCategory; products: MenuProduct[]; deals: MenuDeal[] };

/** Groups the live menu by category. BOGO deals are shown on their product card instead of separately. */
export function useCategoryBlocks(): CategoryBlock[] {
  const { menu } = useSiteData();
  return menu.categories
    .map((category) => ({
      category,
      products: menu.products.filter((p) => p.categoryId === category.id && p.sellable),
      deals: menu.deals.filter((d) => d.categoryId === category.id && d.type === "BUNDLE"),
    }))
    .filter((b) => b.products.length + b.deals.length > 0);
}

export function CategoryNav({ blocks, tone = "light" }: { blocks: CategoryBlock[]; tone?: "light" | "dark" }) {
  const [active, setActive] = useState(blocks[0]?.category.slug);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id.replace("cat-", ""));
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    blocks.forEach((b) => {
      const el = document.getElementById(`cat-${b.category.slug}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [blocks]);

  const dark = tone === "dark";
  return (
    <nav
      aria-label="Menu categories"
      className={`sticky top-[var(--header-h)] z-30 -mx-4 border-b px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-full sm:border sm:px-2 ${
        dark ? "border-white/10 bg-ink/80" : "border-black/5 bg-paper/85"
      }`}
    >
      <ul className="scrollbar-none flex gap-1.5 overflow-x-auto">
        {blocks.map((b) => (
          <li key={b.category.id}>
            <a
              href={`#cat-${b.category.slug}`}
              className={`block whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${
                active === b.category.slug
                  ? "bg-brand-red text-white"
                  : dark
                    ? "text-cream/70 hover:bg-white/10"
                    : "text-ink/70 hover:bg-ink/5"
              }`}
            >
              {b.category.name}
            </a>
          </li>
        ))}
        <li>
          <a
            href="/deals"
            className={`block whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${dark ? "text-cream/70 hover:bg-white/10" : "text-ink/70 hover:bg-ink/5"}`}
          >
            All deals
          </a>
        </li>
      </ul>
    </nav>
  );
}

export function MenuSections() {
  const blocks = useCategoryBlocks();
  return (
    <div className="flex flex-col gap-6">
      <CategoryNav blocks={blocks} />
      {blocks.map((b, bi) => (
        <section key={b.category.id} id={`cat-${b.category.slug}`} className="scroll-mt-40 pt-10" aria-labelledby={`h-${b.category.slug}`}>
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              {b.category.tagline && <p className="eyebrow text-brand-red">{b.category.tagline}</p>}
              <h2 id={`h-${b.category.slug}`} className="display mt-2 text-5xl sm:text-6xl">
                {b.category.name}
              </h2>
            </div>
            {b.category.description && <p className="max-w-md text-ink/60">{b.category.description}</p>}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {b.products.map((p, i) => (
              <div key={p.id} id={p.slug} className="scroll-mt-40">
                <ProductCard product={p} priority={bi === 0 && i < 2} />
              </div>
            ))}
            {b.deals.map((d) => (
              <div key={d.id} id={d.slug} className="scroll-mt-40">
                <DealCard deal={d} />
              </div>
            ))}
          </div>
        </section>
      ))}
      {blocks.length === 0 && (
        <p className="rounded-3xl bg-cream p-10 text-center text-lg font-semibold">The menu is being updated. Please check back shortly.</p>
      )}
    </div>
  );
}
