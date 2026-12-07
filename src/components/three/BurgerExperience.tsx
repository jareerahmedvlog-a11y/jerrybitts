"use client";
/* eslint-disable @next/next/no-img-element -- local fallback photography */

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { NeedButtons } from "@/components/menu/NeedButtons";
import { PriceTag } from "@/components/menu/PriceTag";
import { productDisplayPrice } from "@/lib/pricing";
import type { MenuProduct } from "@/lib/types";
import { useExperience } from "@/state/experience";
import { CinematicEffects } from "./Effects";
import { Burger, BURGER_TIMELINE } from "./food/Burger";
import { easeInOutCubic, seg } from "./noise";
import { SceneCanvas } from "./SceneCanvas";
import { QuietBoundary, ScrollCue, StoryCaption, StoryRail, useScrollProgress, type StoryStage } from "./ScrollStory";
import { Backdrop, ScrollCameraRig, SoftShadow, StudioLights, type CameraKey } from "./Studio";
import { woodTexture } from "./textures";

const T = BURGER_TIMELINE;
const STAGES: StoryStage[] = [
  { at: 0, kicker: "The burger build", title: "Watch it come together", body: "Every layer, in order, as you scroll." },
  { at: T.bottomBun[0], kicker: "01 · The foundation", title: "Toasted bottom bun", body: "A soft, golden bun settles onto the board." },
  { at: T.patty[0], kicker: "02 · Off the grill", title: "Fire-grilled patty", body: "Seared hot for those deep, smoky grill marks." },
  { at: T.cheese[0], kicker: "03 · The melt", title: "Cheese, melting", body: "A slice of cheese drapes over the heat." },
  { at: T.lettuce[0], kicker: "04 · Garden fresh", title: "Crisp & fresh", body: "Lettuce, ripe tomato, red onion and pickles." },
  { at: T.sauce[0] - 0.01, kicker: "05 · Signature sauce", title: "Creamy mayo", body: "A generous swirl, right where it belongs." },
  { at: T.topBun[0], kicker: "06 · Crowned", title: "Sesame top bun", body: "The final layer locks it all in." },
  { at: 0.84, kicker: "07 · Ready", title: "The burger you've been waiting for." },
];
const FINAL = STAGES.length - 1;

const KEYS: CameraKey[] = [
  { p: 0, pos: [0, 3.6, 8.4], look: [0, 0.35, 0] },
  { p: 0.08, pos: [-2.2, 3.1, 6.9], look: [0, 0.45, 0] },
  { p: 0.45, pos: [-0.6, 2.7, 6.6], look: [0, 0.75, 0] },
  { p: 0.62, pos: [0.8, 3.6, 5.6], look: [0, 0.9, 0] },
  { p: 0.82, pos: [1.6, 2.5, 6.2], look: [0, 1.0, 0] },
  { p: 1, pos: [3.6, 1.55, 4.1], look: [0, 1.0, 0] },
];

function Board() {
  const mats = useMemo(() => {
    const wood = woodTexture("dark");
    const top = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55 });
    const side = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.7, color: "#b9a08a" });
    return [side, top, top];
  }, []);
  return (
    <mesh material={mats} position-y={-0.07}>
      <cylinderGeometry args={[2.3, 2.36, 0.14, 96]} />
    </mesh>
  );
}

function BurgerStage({ smooth, low }: { smooth: React.RefObject<number>; low: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!group.current) return;
    const f = easeInOutCubic(seg(smooth.current, 0.82, 1));
    group.current.rotation.y = -0.35 + f * 0.9 + Math.sin(state.clock.elapsedTime * 0.35) * 0.05 * f;
    group.current.position.y = f * 0.05;
  });
  return (
    <group ref={group}>
      <Burger pRef={smooth} lowQuality={low} />
    </group>
  );
}

function Fallback({ product }: { product?: MenuProduct }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(70%_70%_at_50%_45%,#1f6fb8_0%,#0c2f55_55%,#0b0c0f_100%)]">
      <img src="/images/food/burger-layers.webp" alt={product ? `${product.name} layers` : "Burger layers"} className="max-h-[70svh] w-auto opacity-95" />
    </div>
  );
}

export function BurgerExperience({ product, nextHref = "#roll-experience" }: { product?: MenuProduct; nextHref?: string }) {
  const { sectionRef, target, smooth, stage } = useScrollProgress(STAGES);
  const { capability } = useExperience();
  const low = capability.lowPower;
  const price = product ? productDisplayPrice(product) : null;
  const final = stage === FINAL;

  return (
    <section ref={sectionRef} id="burger-experience" className="relative h-[620vh] bg-ink" aria-label="3D burger assembly">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <SceneCanvas
          className="absolute inset-0"
          fallback={<Fallback product={product} />}
          camera={{ position: [0, 3.6, 8.4], fov: 30 }}
        >
          <Backdrop kind="studio" />
          <StudioLights />
          <ScrollCameraRig targetRef={target} smoothRef={smooth} keys={KEYS} />
          <Board />
          <BurgerStage smooth={smooth} low={low} />
          <SoftShadow position={[0, 0.004, 0]} scale={[3.6, 3.6]} opacity={0.75} />
          <SoftShadow position={[0, -0.145, 0]} scale={[6.4, 6.4]} opacity={0.7} />
          {!low && !capability.reducedMotion && (
            <QuietBoundary>
              <CinematicEffects pRef={smooth} from={0.86} focus={[0, 1, 0]} />
            </QuietBoundary>
          )}
        </SceneCanvas>

        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_40%,transparent_55%,rgba(0,0,0,0.55)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-ink via-ink/60 to-transparent md:h-40" />

        <StoryCaption stages={STAGES} stage={stage} finalIndex={FINAL} />
        <StoryRail stages={STAGES} stage={stage} />
        <ScrollCue label="Scroll to build your burger" visible={stage === 0} />

        <div
          className={`absolute inset-x-0 top-[calc(var(--header-h)+1.5rem)] z-10 px-6 text-center transition-all duration-700 ease-[var(--ease-out-expo)] ${
            final ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-6 opacity-0"
          }`}
        >
          <p className="eyebrow text-brand-red">Layer by layer, made for you</p>
          <h2 className="display mx-auto mt-3 max-w-5xl text-[2.6rem] text-cream sm:text-7xl lg:text-[5.5rem]">
            The burger you&apos;ve been waiting for.
          </h2>
        </div>

        <div
          className={`absolute inset-x-0 bottom-0 z-20 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] transition-all duration-700 ease-[var(--ease-out-expo)] ${
            final ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
          }`}
          aria-hidden={!final}
        >
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 rounded-[28px] bg-ink/70 p-5 text-cream ring-1 ring-white/10 backdrop-blur-xl sm:flex-row sm:justify-between sm:p-4 sm:pl-7">
            {product ? (
              <>
                <div className="text-center sm:text-left">
                  <p className="display text-3xl">{product.name}</p>
                  <div className="flex items-center justify-center gap-3 sm:justify-start">
                    {price && <PriceTag price={price.price} regular={price.regular} size="sm" className="text-brand-red" />}
                    {product.badge && <span className="chip bg-white/10">{product.badge}</span>}
                  </div>
                </div>
                <NeedButtons
                  target={{ kind: "product", id: product.id, name: product.name }}
                  disabled={!product.available || !product.sellable}
                  tone="dark"
                  onDontNeedUnselected={() => document.querySelector(nextHref)?.scrollIntoView({ behavior: "smooth" })}
                />
              </>
            ) : (
              <a href="/menu" className="btn-primary">
                See our burgers
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
