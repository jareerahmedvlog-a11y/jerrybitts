"use client";

import Link from "next/link";
import { DealCard } from "@/components/menu/DealCard";
import { useCategoryBlocks, CategoryNav } from "@/components/sections/MenuSections";
import { OrderCTA } from "@/components/sections/OrderCTA";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { ArrowDownIcon, ArrowRightIcon, CubeIcon } from "@/components/ui/icons";
import { useSiteData } from "@/state/site-data";
import { BurgerExperience } from "./BurgerExperience";
import { CategoryStage } from "./ProductStage";
import { RollExperience } from "./RollExperience";

export function Menu3D({ heading = true }: { heading?: boolean }) {
  const blocks = useCategoryBlocks();
  return (
    <section id="menu-3d" className="relative bg-ink text-cream" aria-label="3D menu">
      <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-24 sm:px-6 lg:px-10">
        {heading && (
          <SectionHeading
            tone="dark"
            eyebrow="Explore menu in 3D"
            title={<span className="text-cream">Turn it. Look closer.</span>}
            description="Drag any dish to spin it around. Pick what you like and tap “I need this”."
            className="mb-10"
          />
        )}
        <CategoryNav blocks={blocks} tone="dark" />
        {blocks.map((b, i) => (
          <CategoryStage key={b.category.id} block={b} index={i} />
        ))}
      </div>
    </section>
  );
}

export function Deals3D() {
  const { menu } = useSiteData();
  if (menu.deals.length === 0) return null;
  return (
    <section className="bg-ink text-cream" aria-labelledby="deals-3d">
      <div className="mx-auto max-w-[1400px] px-6 py-24 lg:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading id="deals-3d" tone="dark" eyebrow="Special deals" title={<span className="text-cream">Deals worth sharing</span>} />
          <Link href="/deals" className="btn-ghost w-fit text-cream">
            All deals <ArrowRightIcon size={16} />
          </Link>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {menu.deals
            .filter((d) => d.featured)
            .slice(0, 6)
            .map((d) => (
              <DealCard key={d.id} deal={d} tone="dark" />
            ))}
        </div>
      </div>
    </section>
  );
}

function Hero3D() {
  const { settings } = useSiteData();
  return (
    <section className="relative flex min-h-[100svh] items-center overflow-hidden bg-ink pt-[var(--header-h)] text-cream">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[55%] size-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-red/15 blur-[160px]" />
        <div className="absolute -left-40 top-10 size-[30rem] rounded-full bg-brand-blue/15 blur-[140px]" />
        <p className="display absolute inset-x-0 bottom-[-2vw] select-none whitespace-nowrap text-center text-[17vw] leading-none text-white/[0.035]">Jerry Bites</p>
      </div>
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-7 px-6 text-center">
        <span className="chip animate-fade-up bg-white/10 text-cream ring-1 ring-white/15">
          <CubeIcon size={14} /> 3D experience
        </span>
        <h1 className="display animate-fade-up text-[3.6rem] [animation-delay:80ms] sm:text-8xl lg:text-[8.5rem]">
          {settings.heroHeading}
        </h1>
        <p className="max-w-2xl animate-fade-up text-lg text-cream/65 [animation-delay:160ms]">{settings.heroDescription}</p>
        <div className="flex animate-fade-up flex-wrap justify-center gap-3 [animation-delay:240ms]">
          <a href="#burger-experience" className="btn-primary">
            Build the burger <ArrowDownIcon size={18} />
          </a>
          <a href="#menu-3d" className="btn-ghost text-cream">
            Skip to the menu
          </a>
        </div>
      </div>
    </section>
  );
}

export function ThreeHome() {
  const { settings, productById } = useSiteData();
  const burger = settings.burgerProductId ? productById.get(settings.burgerProductId) : undefined;
  const roll = settings.rollProductId ? productById.get(settings.rollProductId) : undefined;
  return (
    <div className="bg-ink">
      <Hero3D />
      <BurgerExperience product={burger} />
      <RollExperience product={roll} />
      <Menu3D />
      <Deals3D />
      <OrderCTA />
    </div>
  );
}

export function ThreeOurFood() {
  const { settings, productById } = useSiteData();
  const burger = settings.burgerProductId ? productById.get(settings.burgerProductId) : undefined;
  const roll = settings.rollProductId ? productById.get(settings.rollProductId) : undefined;
  return (
    <div className="bg-ink pt-[var(--header-h)]">
      <div className="mx-auto max-w-5xl px-6 py-20 text-center text-cream">
        <p className="eyebrow text-brand-red">Our food</p>
        <h1 className="display mt-4 text-6xl sm:text-8xl">Made in front of you</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-cream/65">
          Scroll through our kitchen: the burger builds itself layer by layer, then the giant Shapater roll goes from dough to tawa to your hands.
        </p>
      </div>
      <BurgerExperience product={burger} />
      <RollExperience product={roll} />
      <Menu3D />
      <OrderCTA />
    </div>
  );
}

export function ThreeMenu() {
  return (
    <div className="bg-ink pt-[var(--header-h)]">
      <Menu3D />
      <OrderCTA />
    </div>
  );
}
