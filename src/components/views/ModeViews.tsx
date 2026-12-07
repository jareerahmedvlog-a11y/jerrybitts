"use client";

import dynamic from "next/dynamic";
import { NormalHome, SignatureBurgerSection, SignatureRollSection } from "@/components/home/NormalHome";
import { DealCard } from "@/components/menu/DealCard";
import { MenuSections } from "@/components/sections/MenuSections";
import { OrderCTA } from "@/components/sections/OrderCTA";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { FlameIcon } from "@/components/ui/icons";
import { useExperience } from "@/state/experience";
import { useSiteData } from "@/state/site-data";

function ThreeLoading() {
  return (
    <div className="grid min-h-[100svh] place-items-center bg-ink text-cream">
      <div className="flex flex-col items-center gap-5">
        <span className="relative grid size-16 place-items-center">
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-white/10 border-t-brand-red" />
          <FlameIcon size={26} className="text-brand-red" />
        </span>
        <p className="eyebrow text-cream/60">Warming up the grill…</p>
      </div>
    </div>
  );
}

const ThreeHome = dynamic(() => import("@/components/three/ThreeViews").then((m) => m.ThreeHome), {
  ssr: false,
  loading: ThreeLoading,
});
const ThreeMenu = dynamic(() => import("@/components/three/ThreeViews").then((m) => m.ThreeMenu), {
  ssr: false,
  loading: ThreeLoading,
});
const ThreeOurFood = dynamic(() => import("@/components/three/ThreeViews").then((m) => m.ThreeOurFood), {
  ssr: false,
  loading: ThreeLoading,
});

export function HomeView() {
  const { mode } = useExperience();
  return mode === "3d" ? <ThreeHome /> : <NormalHome />;
}

export function MenuView() {
  const { mode } = useExperience();
  if (mode === "3d") return <ThreeMenu />;
  return (
    <>
      <section className="bg-paper pt-[var(--header-h)]">
        <div className="mx-auto max-w-[1400px] px-4 pb-24 pt-14 sm:px-6 lg:px-10">
          <SectionHeading eyebrow="Explore menu" title="Our menu" description="Today's prices and live deals. Tap “I need this” on anything you'd like." className="mb-10" />
          <MenuSections />
        </div>
      </section>
      <OrderCTA />
    </>
  );
}

export function OurFoodView() {
  const { mode } = useExperience();
  if (mode === "3d") return <ThreeOurFood />;
  return (
    <>
      <section className="bg-paper pt-[var(--header-h)]">
        <div className="mx-auto max-w-5xl px-6 py-20 text-center">
          <p className="eyebrow text-brand-red">Our food</p>
          <h1 className="display mt-4 text-6xl sm:text-8xl">Made fresh, made big</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-ink/65">
            Fresh dough rolled by hand, paratha crisped on a hot tawa, fillings piled high. Switch to 3D at the top of the page to watch it being made.
          </p>
        </div>
        <div className="mx-auto grid max-w-[1400px] gap-4 px-6 pb-20 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
          {[
            ["01", "Fresh dough", "Kneaded and rolled out into a giant poori paratha."],
            ["02", "On the tawa", "Cooked hot until golden, flaky and crisp."],
            ["03", "Loaded filling", "Chicken, kabab, onions and sauces, edge to edge."],
            ["04", "Rolled hot", "Wrapped tight and handed over while it's steaming."],
          ].map(([n, t, d]) => (
            <div key={n} className="rounded-[28px] bg-white p-7 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.3)] ring-1 ring-black/5">
              <p className="display text-5xl text-brand-red">{n}</p>
              <p className="display mt-4 text-3xl">{t}</p>
              <p className="mt-2 text-sm text-ink/65">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <SignatureRollSection />
      <SignatureBurgerSection />
      <OrderCTA />
    </>
  );
}

export function DealsView() {
  const { mode } = useExperience();
  const { menu } = useSiteData();
  const dark = mode === "3d";
  const featured = menu.deals.filter((d) => d.featured);
  const rest = menu.deals.filter((d) => !d.featured);
  return (
    <>
      <section className={`pt-[var(--header-h)] ${dark ? "bg-ink text-cream" : "bg-paper"}`}>
        <div className="mx-auto max-w-[1400px] px-6 pb-24 pt-14 lg:px-10">
          <SectionHeading
            tone={dark ? "dark" : "light"}
            eyebrow="Special deals"
            title="Today's deals"
            description="Bundles, squad deals and Buy One Get One Free offers that are live right now. Prices are confirmed when you complete your order."
            className="mb-12"
          />
          {menu.deals.length === 0 ? (
            <p className={`rounded-3xl p-10 text-center text-lg font-semibold ${dark ? "bg-white/5" : "bg-cream"}`}>
              No deals are running right now. Check back soon!
            </p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[...featured, ...rest].map((d) => (
                <DealCard key={d.id} deal={d} tone={dark ? "dark" : "light"} />
              ))}
            </div>
          )}
        </div>
      </section>
      <OrderCTA />
    </>
  );
}
