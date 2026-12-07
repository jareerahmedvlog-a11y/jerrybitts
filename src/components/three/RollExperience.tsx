"use client";
/* eslint-disable @next/next/no-img-element -- local fallback photography */

import { RollDealPicker } from "@/components/sections/RollDealPicker";
import type { MenuProduct } from "@/lib/types";
import { useExperience } from "@/state/experience";
import { CinematicEffects } from "./Effects";
import { ROLL_STATIONS, ROLL_TIMELINE, RollKitchen } from "./food/Roll";
import { SceneCanvas } from "./SceneCanvas";
import { QuietBoundary, ScrollCue, StoryCaption, StoryRail, useScrollProgress, type StoryStage } from "./ScrollStory";
import { Backdrop, ScrollCameraRig, SoftShadow, StudioLights, type CameraKey } from "./Studio";

const T = ROLL_TIMELINE;
const { A, B, C } = ROLL_STATIONS;

const KEYS: CameraKey[] = [
  { p: 0, pos: [A + 1.4, 4.8, 6.8], look: [A + 0.6, 0.2, 0] },
  { p: 0.05, pos: [A + 0.5, 3.7, 4.6], look: [A, 0.1, 0] },
  { p: 0.15, pos: [A + 0.9, 3.6, 4.6], look: [A + 0.4, 0.1, 0] },
  { p: 0.23, pos: [B + 0.8, 3.1, 4.7], look: [B, 0.3, 0] },
  { p: 0.38, pos: [B - 0.9, 2.6, 4.3], look: [B, 0.32, 0] },
  { p: 0.47, pos: [C + 0.3, 4.6, 3.7], look: [C, 0.15, 0] },
  { p: 0.65, pos: [C - 0.5, 4.1, 3.5], look: [C, 0.25, 0] },
  { p: 0.8, pos: [C + 1.7, 2.6, 4.1], look: [C, 0.35, 0] },
  { p: 1, pos: [C + 2.9, 2.5, 3.4], look: [C - 0.1, 0.1, 0.2] },
];

function Fallback() {
  return (
    <div className="absolute inset-0">
      <img src="/images/food/shapater-roll.webp" alt="Giant Shapater roll" className="size-full object-cover opacity-80" />
    </div>
  );
}

export function RollExperience({ product, nextHref = "#menu-3d" }: { product?: MenuProduct; nextHref?: string }) {
  const ingredients = product?.ingredients ?? [];
  const fillingNames = ingredients.filter((i) => !/paratha|dough|bread/i.test(i));
  const stages: StoryStage[] = [
    { at: 0, kicker: "The roll station", title: "From dough to tawa", body: "Our giant Shapater roll, made from scratch." },
    { at: T.rolling[0], kicker: "01 · Fresh dough", title: "Rolled out giant", body: "Fresh dough, hand-rolled into a big poori paratha." },
    { at: T.toTawa[0], kicker: "02 · On the tawa", title: "Hot, golden, flaky", body: "A splash of oil, a flip, and it crisps up golden." },
    {
      at: T.fillings[0],
      kicker: "03 · The filling",
      title: "Loaded edge to edge",
      body: fillingNames.length ? fillingNames.join(" · ") : "Our signature filling, piled high.",
    },
    { at: T.sauces[0], kicker: "04 · Sauces", title: "Zig-zag of sauce", body: "Creamy mayo and house sauces across every bite." },
    { at: T.wrap[0], kicker: "05 · Rolled tight", title: "Wrapped hot", body: "Folded around the filling while it's still steaming." },
    { at: 0.82, kicker: "06 · Ready", title: "Meet the giant Shapater roll." },
  ];
  const FINAL = stages.length - 1;
  const { sectionRef, target, smooth, stage } = useScrollProgress(stages);
  const { capability } = useExperience();
  const low = capability.lowPower;
  const final = stage === FINAL;

  return (
    <section ref={sectionRef} id="roll-experience" className="relative h-[760vh] bg-ink" aria-label="3D giant Shapater roll preparation">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <SceneCanvas className="absolute inset-0" fallback={<Fallback />} camera={{ position: KEYS[0].pos, fov: 32 }}>
          <Backdrop kind="kitchen" />
          <StudioLights warm />
          <ScrollCameraRig targetRef={target} smoothRef={smooth} keys={KEYS} />
          <RollKitchen pRef={smooth} ingredients={ingredients} lowQuality={low} />
          <SoftShadow position={[A, 0.004, 0]} scale={[2.6, 2.6]} opacity={0.45} />
          <SoftShadow position={[B, 0.004, 0]} scale={[4.6, 4.6]} opacity={0.65} />
          <SoftShadow position={[C, 0.004, 0]} scale={[4.6, 3.6]} opacity={0.6} />
          <SoftShadow position={[C, 0.146, 0]} scale={[1.6, 3.6]} opacity={0.5} />
          {!low && !capability.reducedMotion && (
            <QuietBoundary>
              <CinematicEffects pRef={smooth} from={0.84} focus={[C, 0.4, 0]} />
            </QuietBoundary>
          )}
        </SceneCanvas>

        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_40%,transparent_55%,rgba(0,0,0,0.55)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-ink via-ink/60 to-transparent md:h-48" />

        <StoryCaption stages={stages} stage={stage} finalIndex={FINAL} />
        <StoryRail stages={stages} stage={stage} />
        <ScrollCue label="Scroll to make the giant roll" visible={stage === 0} />

        <div
          className={`absolute inset-x-0 top-[calc(var(--header-h)+1.5rem)] z-10 px-6 text-center transition-all duration-700 ease-[var(--ease-out-expo)] ${
            final ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-6 opacity-0"
          }`}
        >
          <p className="eyebrow text-brand-red">Our signature</p>
          <h2 className="display mx-auto mt-3 max-w-5xl text-[2.6rem] text-cream sm:text-7xl lg:text-[5.5rem]">
            Meet the giant Shapater roll.
          </h2>
        </div>

        <div
          className={`absolute inset-x-0 bottom-0 z-20 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-all duration-700 ease-[var(--ease-out-expo)] ${
            final ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
          }`}
          aria-hidden={!final}
        >
          <div className="mx-auto max-w-3xl rounded-[28px] bg-ink/75 p-4 text-cream ring-1 ring-white/10 backdrop-blur-xl sm:p-5">
            {product ? (
              <RollDealPicker
                product={product}
                tone="dark"
                onDontNeedUnselected={() => document.querySelector(nextHref)?.scrollIntoView({ behavior: "smooth" })}
              />
            ) : (
              <a href="/menu" className="btn-primary">
                See our rolls
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
