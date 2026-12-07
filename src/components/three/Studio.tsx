"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { easeInOutCubic } from "./noise";
import { backdropTexture, shadowTexture } from "./textures";

/** Food-photography lighting: warm key, brand-blue rim, soft fill, studio reflections. */
export function StudioLights({ warm = false }: { warm?: boolean }) {
  return (
    <>
      <hemisphereLight args={[warm ? "#ffe2bf" : "#fff1de", "#1a1210", 0.45]} />
      <directionalLight position={[4, 7, 5]} intensity={2.4} color={warm ? "#ffd9b0" : "#fff0dc"} />
      <directionalLight position={[-5, 3.5, -4]} intensity={1.7} color="#7cc4ff" />
      <pointLight position={[-3.5, 1.5, 3]} intensity={6} distance={12} color="#ff6a4d" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={1.4} color={warm ? "#ffb070" : "#ffd7a8"} position={[5, 2, 3]} rotation-y={-Math.PI / 3} scale={[4, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#6fb8ff" position={[-5, 2, -2]} rotation-y={Math.PI / 3} scale={[4, 3, 1]} />
        <Lightformer form="ring" intensity={0.8} position={[0, 1, 6]} scale={3} />
      </Environment>
    </>
  );
}

/** Soft shadow decal: grounds food on boards and counters without a per-frame shadow pass. */
export function SoftShadow({
  position,
  scale,
  opacity = 0.6,
  rotation = 0,
}: {
  position: [number, number, number];
  scale: [number, number];
  opacity?: number;
  rotation?: number;
}) {
  const map = useMemo(() => shadowTexture(), []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotation]} scale={[scale[0], scale[1], 1]} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={map} color="#000000" transparent opacity={opacity} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

/** Gradient backdrop drawn as the scene background (keeps post-processing alpha-safe). */
export function Backdrop({ kind = "studio" as "studio" | "kitchen" }) {
  const texture = useMemo(() => backdropTexture(kind), [kind]);
  return <primitive attach="background" object={texture} />;
}

export type CameraKey = { p: number; pos: [number, number, number]; look: [number, number, number] };

function sample(keys: CameraKey[], p: number, pos: THREE.Vector3, look: THREE.Vector3) {
  if (p <= keys[0].p) {
    pos.set(...keys[0].pos);
    look.set(...keys[0].look);
    return;
  }
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (p <= b.p) {
      const t = easeInOutCubic((p - a.p) / (b.p - a.p));
      pos.set(a.pos[0] + (b.pos[0] - a.pos[0]) * t, a.pos[1] + (b.pos[1] - a.pos[1]) * t, a.pos[2] + (b.pos[2] - a.pos[2]) * t);
      look.set(a.look[0] + (b.look[0] - a.look[0]) * t, a.look[1] + (b.look[1] - a.look[1]) * t, a.look[2] + (b.look[2] - a.look[2]) * t);
      return;
    }
  }
  const last = keys[keys.length - 1];
  pos.set(...last.pos);
  look.set(...last.look);
}

/**
 * Smooths the raw scroll progress into `smoothRef` and flies the camera along keyframes.
 * Portrait screens get extra distance so the food stays fully in frame.
 */
export function ScrollCameraRig({
  targetRef,
  smoothRef,
  keys,
  orbit = 0,
}: {
  targetRef: React.RefObject<number>;
  smoothRef: React.RefObject<number>;
  keys: CameraKey[];
  orbit?: number;
}) {
  const pos = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());
  const currentLook = useRef<THREE.Vector3 | null>(null);
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    smoothRef.current += (targetRef.current - smoothRef.current) * (1 - Math.exp(-dt * 6));
    const p = smoothRef.current;
    sample(keys, p, pos.current, look.current);
    const aspect = state.size.width / Math.max(1, state.size.height);
    const pull = aspect < 1 ? 1.15 + (1 - aspect) * 0.95 : aspect < 1.3 ? 1.1 : 1;
    const offset = pos.current.clone().sub(look.current).multiplyScalar(pull);
    if (orbit) offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(state.clock.elapsedTime * 0.15) * orbit);
    const target = look.current.clone().add(offset);
    const cam = state.camera;
    cam.position.lerp(target, 1 - Math.exp(-dt * 4));
    if (!currentLook.current) currentLook.current = look.current.clone();
    currentLook.current.lerp(look.current, 1 - Math.exp(-dt * 4));
    cam.lookAt(currentLook.current);
  });
  return null;
}
