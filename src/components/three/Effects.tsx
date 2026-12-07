"use client";

import { useFrame } from "@react-three/fiber";
import { DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useRef } from "react";
import { seg } from "./noise";

type DofLike = { bokehScale: number };

/** Depth of field that eases in for the hero shot, plus a soft vignette. Desktop-class GPUs only. */
export function CinematicEffects({
  pRef,
  from,
  focus,
}: {
  pRef: React.RefObject<number>;
  from: number;
  focus: [number, number, number];
}) {
  const dof = useRef<DofLike>(null);
  useFrame(() => {
    if (dof.current) dof.current.bokehScale = seg(pRef.current, from, from + 0.08) * 2.4;
  });
  return (
    <EffectComposer multisampling={4}>
      {/* focusRange is in world units: keeps the whole dish sharp and softens what's around it. */}
      <DepthOfField ref={dof as never} target={focus} focusRange={2.6} bokehScale={0} resolutionScale={0.5} />
      <Vignette offset={0.28} darkness={0.62} eskil={false} />
    </EffectComposer>
  );
}
