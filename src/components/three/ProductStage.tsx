"use client";

import { PresentationControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useRef, useState } from "react";
import * as THREE from "three";
import { FoodImage } from "@/components/menu/FoodImage";
import { NeedButtons } from "@/components/menu/NeedButtons";
import { OptionPicker, ProductBadges } from "@/components/menu/ProductCard";
import { dealTarget } from "@/components/menu/DealCard";
import { PriceTag } from "@/components/menu/PriceTag";
import type { CategoryBlock } from "@/components/sections/MenuSections";
import { CheckIcon, RotateIcon } from "@/components/ui/icons";
import { productDisplayPrice } from "@/lib/pricing";
import type { BuiltinModel, MenuDeal, MenuProduct } from "@/lib/types";
import { useExperience } from "@/state/experience";
import { useSelection } from "@/state/selection";
import { useSiteData } from "@/state/site-data";
import { Burger } from "./food/Burger";
import { GltfModel } from "./food/GltfModel";
import { Pizza } from "./food/Pizza";
import { FinishedRoll } from "./food/Roll";
import { TikkaPlate } from "./food/Tikka";
import { SceneCanvas, SceneErrorBoundary } from "./SceneCanvas";
import { Backdrop, SoftShadow, StudioLights } from "./Studio";

type StageItem =
  | { id: string; type: "product"; product: MenuProduct }
  | { id: string; type: "deal"; deal: MenuDeal };

type ModelSpec = {
  url: string | null;
  builtin: BuiltinModel;
  count: number;
  ingredients: string[];
  name: string;
  animate: boolean;
  extra: number;
};

function specFor(item: StageItem, productById: Map<string, MenuProduct>): ModelSpec | null {
  if (item.type === "product") {
    const p = item.product;
    if (!p.modelUrl && p.builtinModel === "NONE") return null;
    return { url: p.modelUrl, builtin: p.builtinModel, count: 1, ingredients: p.ingredients, name: p.name, animate: p.animationEnabled, extra: 0 };
  }
  const d = item.deal;
  for (const it of d.items) {
    const p = productById.get(it.productId);
    if (!p || (!p.modelUrl && p.builtinModel === "NONE")) continue;
    const others = d.items.filter((o) => o.productId !== it.productId).reduce((s, o) => s + o.quantity, 0);
    const count = d.type === "BOGO" ? d.buyQuantity + d.freeQuantity : it.quantity;
    return { url: p.modelUrl, builtin: p.builtinModel, count: Math.min(3, count), ingredients: p.ingredients, name: p.name, animate: p.animationEnabled, extra: others };
  }
  return null;
}

function pizzaSize(name: string) {
  if (/small/i.test(name)) return 0.8;
  if (/large/i.test(name)) return 1.12;
  return 0.96;
}

function Builtin({ spec, low }: { spec: ModelSpec; low: boolean }) {
  switch (spec.builtin) {
    case "BURGER":
      return (
        <group scale={0.95}>
          <Burger lowQuality={low} />
        </group>
      );
    case "ROLL":
      return (
        <group rotation-y={0.5} position-y={0.02}>
          <FinishedRoll ingredients={spec.ingredients} lowQuality={low} />
        </group>
      );
    case "PIZZA":
      return <Pizza size={pizzaSize(spec.name)} lowQuality={low} />;
    case "TIKKA":
      return <TikkaPlate lowQuality={low} chapati={spec.extra || 2} />;
    default:
      return null;
  }
}

function Arranged({ spec, low }: { spec: ModelSpec; low: boolean }) {
  const single = spec.url ? (
    <SceneErrorBoundary fallback={<Builtin spec={spec} low={low} />}>
      <Suspense fallback={null}>
        <GltfModel url={spec.url} animate={spec.animate} />
      </Suspense>
    </SceneErrorBoundary>
  ) : (
    <Builtin spec={spec} low={low} />
  );
  if (spec.count <= 1) return single;
  const n = spec.count;
  const isPizza = spec.builtin === "PIZZA" && !spec.url;
  return (
    <group scale={n === 2 ? 0.78 : 0.68}>
      {Array.from({ length: n }, (_, i) => {
        const offset = i - (n - 1) / 2;
        return (
          <group
            key={i}
            position={isPizza ? [offset * 1.1, i * 0.32, offset * -0.4] : [offset * 1.15, 0, Math.abs(offset) * -0.6]}
            rotation-y={isPizza ? i * 0.6 : offset * 0.25}
          >
            {single}
          </group>
        );
      })}
    </group>
  );
}

function Turntable({ children, spin }: { children: React.ReactNode; spin: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const scale = useRef(0.6);
  useFrame((_, delta) => {
    if (!ref.current) return;
    scale.current += (1 - scale.current) * (1 - Math.exp(-delta * 6));
    ref.current.scale.setScalar(scale.current);
    if (spin) ref.current.rotation.y += delta * 0.32;
  });
  return <group ref={ref}>{children}</group>;
}

function itemPrice(item: StageItem) {
  if (item.type === "product") return productDisplayPrice(item.product);
  return item.deal.price != null ? { price: item.deal.price, regular: item.deal.compareAtPrice, from: false } : null;
}

export function CategoryStage({ block, index }: { block: CategoryBlock; index: number }) {
  const { productById } = useSiteData();
  const { capability } = useExperience();
  const { keyFor, quantityOf } = useSelection();
  // 3D stages only list products that actually have a 3D presentation.
  // Photo-only items (e.g. Arabic Steak) stay in Normal mode.
  const items: StageItem[] = [
    ...block.products
      .filter((p) => p.modelUrl != null || p.builtinModel !== "NONE")
      .map((p) => ({ id: `p-${p.id}`, type: "product" as const, product: p })),
    ...block.deals.map((d) => ({ id: `d-${d.id}`, type: "deal" as const, deal: d })),
  ];
  const [activeId, setActiveId] = useState(items[0]?.id);
  const active = items.find((i) => i.id === activeId) ?? items[0];
  const [optionId, setOptionId] = useState<string | null>(null);
  if (!active) return null;

  const spec = specFor(active, productById);
  const name = active.type === "product" ? active.product.name : active.deal.title;
  const image = active.type === "product" ? active.product.imageUrl : active.deal.imageUrl;
  const price = itemPrice(active);
  const low = capability.lowPower;
  const reverse = index % 2 === 1;

  const activeProductOption =
    active.type === "product" && active.product.options.length > 0
      ? active.product.options.find((o) => o.id === optionId)?.id ?? active.product.options[0].id
      : null;
  const target =
    active.type === "product"
      ? { kind: "product" as const, id: active.product.id, optionId: activeProductOption, name: active.product.name }
      : dealTarget(active.deal);
  const sellable = active.type === "product" ? active.product.sellable && active.product.available : active.deal.available;
  const bogoNeedsOption =
    active.type === "deal" && active.deal.type === "BOGO" && (productById.get(active.deal.items[0].productId)?.options.length ?? 0) > 0;

  return (
    <section id={`cat-${block.category.slug}`} className="scroll-mt-28 py-16 sm:py-24" aria-labelledby={`stage-${block.category.slug}`}>
      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          {block.category.tagline && <p className="eyebrow text-brand-red">{block.category.tagline}</p>}
          <h2 id={`stage-${block.category.slug}`} className="display mt-2 text-6xl text-cream sm:text-7xl">
            {block.category.name}
          </h2>
        </div>
        {block.category.description && <p className="max-w-md text-cream/60">{block.category.description}</p>}
      </div>

      <div className={`grid items-start gap-8 lg:grid-cols-[1.25fr_1fr] ${reverse ? "lg:[&>*:first-child]:order-2" : ""}`}>
        <div className="relative overflow-hidden rounded-[32px] bg-charcoal ring-1 ring-white/10 lg:sticky lg:top-28">
          <div className="relative aspect-[4/3.4] w-full sm:aspect-[4/3]">
            {spec ? (
              <SceneCanvas
                key={block.category.id}
                className="absolute inset-0"
                camera={{ position: [0, 2.7, 6.2], fov: 30 }}
                mountMargin="60% 0px"
                fallback={<FoodImage src={image} alt={name} className="absolute inset-0 size-full" />}
              >
                <Backdrop kind="studio" />
                <StudioLights />
                <PresentationControls global={false} cursor snap speed={1.4} polar={[-0.15, 0.3]} azimuth={[-Infinity, Infinity]}>
                  <group position-y={-0.55}>
                    <Turntable key={active.id} spin={spec.animate && !capability.reducedMotion}>
                      <Arranged spec={spec} low={low} />
                    </Turntable>
                  </group>
                </PresentationControls>
                <SoftShadow position={[0, -0.548, 0]} scale={[4.2, 4.2]} opacity={0.7} />
              </SceneCanvas>
            ) : (
              <FoodImage src={image} alt={name} className="absolute inset-0 size-full" sizes="(min-width:1024px) 55vw, 100vw" />
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-charcoal to-transparent" />
            <div className="pointer-events-none absolute inset-x-6 bottom-5 flex items-end justify-between gap-4">
              <div>
                <p className="display text-4xl text-cream">{name}</p>
                {price && <PriceTag price={price.price} regular={price.regular} from={price.from} className="text-brand-red" />}
              </div>
              {spec && (
                <span className="chip shrink-0 bg-white/10 text-cream/80 backdrop-blur">
                  <RotateIcon size={13} /> Drag to rotate
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2.5" role="listbox" aria-label={`${block.category.name} items`}>
            {items.map((it) => {
              const on = it.id === active.id;
              const p = itemPrice(it);
              const t =
                it.type === "product"
                  ? { kind: "product" as const, id: it.product.id, optionId: it.product.options[0]?.id ?? null }
                  : dealTarget(it.deal);
              const inSel = quantityOf(keyFor(t));
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => {
                      setActiveId(it.id);
                      setOptionId(null);
                    }}
                    className={`flex w-full items-center gap-4 rounded-3xl p-3 pr-5 text-left transition ${
                      on ? "bg-white text-ink" : "bg-white/[0.04] text-cream ring-1 ring-white/10 hover:bg-white/[0.08]"
                    }`}
                  >
                    <FoodImage
                      src={it.type === "product" ? it.product.imageUrl : it.deal.imageUrl}
                      alt=""
                      label=" "
                      className="size-16 shrink-0 rounded-2xl"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-extrabold">{it.type === "product" ? it.product.name : it.deal.title}</span>
                      <span className={`block truncate text-xs ${on ? "text-ink/60" : "text-cream/50"}`}>
                        {it.type === "product" ? it.product.badge ?? it.product.bogo?.badge ?? it.product.promoLabel ?? "" : it.deal.badge ?? ""}
                      </span>
                    </span>
                    {inSel > 0 && (
                      <span className="chip bg-brand-blue text-white">
                        <CheckIcon size={11} /> {inSel}
                      </span>
                    )}
                    {p && <span className="display text-xl">{p.from ? "from " : ""}Rs. {p.price.toLocaleString("en-PK")}</span>}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex flex-col gap-4 rounded-[28px] bg-white/[0.04] p-6 text-cream ring-1 ring-white/10">
            {active.type === "product" && <ProductBadges product={active.product} />}
            <p className="text-sm leading-relaxed text-cream/70">
              {active.type === "product" ? active.product.description : active.deal.description}
            </p>
            {active.type === "deal" && (
              <p className="text-sm font-semibold text-cream/80">
                Includes: {active.deal.items.map((i) => `${i.quantity} x ${i.name}`).join(", ")}
              </p>
            )}
            {active.type === "product" && active.product.bogo && (
              <p className="text-sm font-bold text-brand-red">Order 1, get {active.product.bogo.freeQuantity} free - applied automatically.</p>
            )}
            {active.type === "product" && (
              <OptionPicker product={active.product} value={activeProductOption} onChange={setOptionId} tone="dark" />
            )}
            {bogoNeedsOption ? (
              <a href="/menu" className="btn-ghost w-fit">
                Choose an option first
              </a>
            ) : (
              <NeedButtons target={target} disabled={!sellable} disabledLabel={active.type === "product" && !active.product.sellable ? "In deals only" : "Sold out"} tone="dark" />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
