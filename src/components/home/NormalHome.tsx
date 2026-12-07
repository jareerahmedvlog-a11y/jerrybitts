"use client";
/* eslint-disable @next/next/no-img-element -- pre-optimised local photography */

import Link from "next/link";
import { DealCard } from "@/components/menu/DealCard";
import { FoodImage } from "@/components/menu/FoodImage";
import { NeedButtons } from "@/components/menu/NeedButtons";
import { PriceTag } from "@/components/menu/PriceTag";
import { BranchCard } from "@/components/sections/BranchCards";
import { MenuSections } from "@/components/sections/MenuSections";
import { OrderCTA } from "@/components/sections/OrderCTA";
import { RollDealPicker } from "@/components/sections/RollDealPicker";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { ArrowDownIcon, ArrowRightIcon, FlameIcon, StoreIcon, TruckIcon } from "@/components/ui/icons";
import { productDisplayPrice } from "@/lib/pricing";
import { useSiteData } from "@/state/site-data";

export function Marquee({ words, tone = "red" }: { words: string[]; tone?: "red" | "ink" }) {
  const row = [...words, ...words];
  return (
    <div className={`overflow-hidden py-4 ${tone === "red" ? "bg-brand-red text-white" : "bg-ink text-cream"}`} aria-hidden>
      <div className="flex w-max animate-[marquee_38s_linear_infinite] gap-10 whitespace-nowrap">
        {[0, 1].map((k) => (
          <div key={k} className="flex gap-10">
            {row.map((w, i) => (
              <span key={`${k}-${i}`} className="display flex items-center gap-10 text-3xl sm:text-4xl">
                {w}
                <FlameIcon size={22} className="opacity-70" />
              </span>
            ))}
          </div>
        ))}
      </div>
      <style>{`@keyframes marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </div>
  );
}

export function SignatureRollSection({ tone = "dark" }: { tone?: "light" | "dark" }) {
  const { settings, productById } = useSiteData();
  const roll = settings.rollProductId ? productById.get(settings.rollProductId) : undefined;
  if (!roll) return null;
  const dark = tone === "dark";
  return (
    <section className={`relative overflow-hidden ${dark ? "bg-ink text-cream" : "bg-cream text-ink"}`} aria-labelledby="roll-title">
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-6 py-24 lg:grid-cols-[1.15fr_1fr] lg:px-10 lg:py-32">
        <div className="relative">
          <div className="absolute -inset-6 rounded-[44px] bg-brand-red/20 blur-3xl" />
          <FoodImage
            src={roll.imageUrl}
            alt={roll.name}
            className="relative aspect-[16/10] w-full rounded-[36px] shadow-2xl"
            sizes="(min-width: 1024px) 55vw, 100vw"
          />
          <span className="absolute -bottom-5 left-6 chip bg-white px-4 py-2 text-ink shadow-xl">
            <FlameIcon size={14} className="text-brand-red" /> Cooked fresh on the tawa
          </span>
        </div>
        <div className="flex flex-col gap-6">
          <p className="eyebrow text-brand-red">Our signature</p>
          <h2 id="roll-title" className="display text-6xl sm:text-7xl">
            Meet the giant Shapater roll.
          </h2>
          <p className={`text-lg leading-relaxed ${dark ? "text-cream/70" : "text-ink/70"}`}>{roll.description}</p>
          {roll.ingredients.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {roll.ingredients.map((i) => (
                <li key={i} className={`rounded-full px-3 py-1.5 text-xs font-bold ${dark ? "bg-white/10" : "bg-white"}`}>
                  {i}
                </li>
              ))}
            </ul>
          )}
          <RollDealPicker product={roll} tone={tone} />
        </div>
      </div>
    </section>
  );
}

export function SignatureBurgerSection() {
  const { settings, productById } = useSiteData();
  const burger = settings.burgerProductId ? productById.get(settings.burgerProductId) : undefined;
  if (!burger || !burger.sellable) return null;
  const price = productDisplayPrice(burger);
  return (
    <section className="relative overflow-hidden bg-[#0f4f8f] text-white" aria-labelledby="burger-title">
      <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_70%_50%,#1f7fd0_0%,#0d3f73_60%,#081f3b_100%)]" />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-10 px-6 py-24 lg:grid-cols-2 lg:px-10">
        <div className="order-2 flex flex-col gap-6 lg:order-1">
          <p className="eyebrow text-white/70">Layer by layer</p>
          <h2 id="burger-title" className="display text-6xl sm:text-7xl lg:text-8xl">
            The burger you&apos;ve been waiting for.
          </h2>
          <p className="max-w-lg text-lg text-white/75">{burger.description}</p>
          <div className="flex items-center gap-4">
            <span className="display text-3xl">{burger.name}</span>
            {price && <PriceTag price={price.price} regular={price.regular} />}
          </div>
          {burger.badge && <span className="chip w-fit bg-brand-red text-white">{burger.badge}</span>}
          <NeedButtons
            target={{ kind: "product", id: burger.id, name: burger.name }}
            disabled={!burger.available}
            tone="dark"
            size="lg"
          />
        </div>
        <div className="order-1 flex justify-center lg:order-2">
          <img
            src="/images/food/burger-layers.webp"
            alt={`${burger.name} layers: bun, onion, tomato, pickles, cheese, patty and lettuce`}
            className="w-full max-w-[520px] [mask-image:radial-gradient(closest-side,black_78%,transparent)]"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}

export function NormalHome() {
  const { settings, menu, branches } = useSiteData();
  const featuredDeals = menu.deals.filter((d) => d.featured).slice(0, 6);
  const roll = settings.rollProductId ? menu.products.find((p) => p.id === settings.rollProductId) : undefined;
  const rollPrice = roll ? productDisplayPrice(roll) : null;
  const categories = menu.categories.map((c) => c.name.toUpperCase());

  return (
    <>
      <section className="relative overflow-hidden bg-paper pt-[var(--header-h)]">
        <div className="pointer-events-none absolute -right-40 top-20 size-[40rem] rounded-full bg-brand-red/10 blur-[120px]" />
        <div className="pointer-events-none absolute -left-40 bottom-0 size-[30rem] rounded-full bg-brand-blue/10 blur-[120px]" />
        <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 px-6 pb-20 pt-10 lg:grid-cols-[1fr_1.05fr] lg:px-10 lg:pb-28 lg:pt-16">
          <div className="flex flex-col gap-7">
            <p className="eyebrow animate-fade-up text-brand-red">{settings.siteName} · Karachi</p>
            <h1 className="display animate-fade-up text-[3.4rem] [animation-delay:80ms] sm:text-7xl xl:text-[6.2rem]">
              {settings.heroHeading}
            </h1>
            <p className="max-w-xl animate-fade-up text-lg leading-relaxed text-ink/65 [animation-delay:160ms]">
              {settings.heroDescription}
            </p>
            <div className="flex animate-fade-up flex-wrap gap-3 [animation-delay:240ms]">
              <Link href="/menu" className="btn-primary">
                Explore the menu <ArrowRightIcon size={18} />
              </Link>
              <Link href="/deals" className="btn-ghost">
                Today&apos;s deals
              </Link>
            </div>
            <div className="flex animate-fade-up flex-wrap gap-x-8 gap-y-3 pt-4 text-sm font-bold text-ink/70 [animation-delay:320ms]">
              {rollPrice && (
                <span className="flex items-center gap-2">
                  <FlameIcon size={18} className="text-brand-red" /> Giant rolls from Rs. {rollPrice.price.toLocaleString("en-PK")}
                </span>
              )}
              <span className="flex items-center gap-2">
                <StoreIcon size={18} className="text-brand-red" /> {branches.length} branches in Karachi
              </span>
              {settings.deliveryEnabled && (
                <span className="flex items-center gap-2">
                  <TruckIcon size={18} className="text-brand-red" /> Delivery & takeaway
                </span>
              )}
            </div>
          </div>
          <div className="relative grid animate-fade-up grid-cols-6 grid-rows-6 gap-3 [animation-delay:200ms] sm:gap-4 lg:h-[620px]">
            <div className="col-span-6 row-span-4 overflow-hidden rounded-[36px] shadow-2xl sm:col-span-4 sm:row-span-6">
              <img src="/images/food/shapater-roll.webp" alt="Giant Shapater roll cut open" className="size-full object-cover" fetchPriority="high" />
            </div>
            <div className="col-span-3 row-span-2 overflow-hidden rounded-[28px] shadow-xl sm:col-span-2 sm:row-span-3">
              <img src="/images/food/pizza.webp" alt="Loaded chicken pizza" className="size-full object-cover" />
            </div>
            <div className="col-span-3 row-span-2 overflow-hidden rounded-[28px] shadow-xl sm:col-span-2 sm:row-span-3">
              <img src="/images/food/chicken-roll.webp" alt="Chicken rolls" className="size-full object-cover" />
            </div>
          </div>
        </div>
        <a href="#signature" className="mx-auto mb-6 flex w-fit items-center gap-2 text-xs font-bold uppercase tracking-[0.3em] text-ink/40 hover:text-ink">
          Scroll <ArrowDownIcon size={14} />
        </a>
      </section>

      <Marquee words={categories.length ? categories : ["JERRY BITES"]} />

      <div id="signature">
        <SignatureRollSection />
      </div>
      <SignatureBurgerSection />

      {featuredDeals.length > 0 && (
        <section className="bg-paper" aria-labelledby="deals-title">
          <div className="mx-auto max-w-[1400px] px-6 py-24 lg:px-10">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <SectionHeading id="deals-title" eyebrow="Special deals" title="Deals worth sharing" description="Bundles and promotions that are live right now." />
              <Link href="/deals" className="btn-ghost w-fit">
                All deals <ArrowRightIcon size={16} />
              </Link>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredDeals.map((d) => (
                <DealCard key={d.id} deal={d} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-cream/60" aria-labelledby="menu-title">
        <div className="mx-auto max-w-[1400px] px-4 py-24 sm:px-6 lg:px-10">
          <SectionHeading id="menu-title" eyebrow="Explore menu" title="The full menu" description="Everything we make, with today's prices." className="mb-10" />
          <MenuSections />
        </div>
      </section>

      {branches.length > 0 && (
        <section className="bg-paper" aria-labelledby="branches-title">
          <div className="mx-auto max-w-[1400px] px-6 py-24 lg:px-10">
            <SectionHeading id="branches-title" eyebrow="Our branches" title="Find us in Karachi" className="mb-12" />
            <div className="grid gap-6 md:grid-cols-2">
              {branches.map((b, i) => (
                <BranchCard key={b.id} branch={b} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}

      <OrderCTA />
    </>
  );
}

export function ProductThumb({ src, alt }: { src: string | null; alt: string }) {
  return <FoodImage src={src} alt={alt} className="size-full" />;
}
