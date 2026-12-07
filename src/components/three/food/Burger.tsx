"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { bunBottomGeometry, bunTopGeometry, lettuceGeometry, pattyGeometry } from "../geometry";
import { dropOffset, easeOutCubic, mulberry32, seg } from "../noise";
import {
  bunCrumbTexture,
  bunSideTexture,
  bunTopTexture,
  crispyTextures,
  cheeseTexture,
  lettuceTexture,
  pattyTextures,
  pickleTexture,
  tomatoTexture,
} from "../textures";

/** Scroll timeline for the burger build (0..1). */
export const BURGER_TIMELINE = {
  bottomBun: [0.06, 0.16],
  patty: [0.16, 0.27],
  cheese: [0.27, 0.35],
  melt: [0.32, 0.46],
  lettuce: [0.4, 0.48],
  tomato: [0.46, 0.54],
  onion: [0.5, 0.57],
  pickle: [0.53, 0.59],
  sauce: [0.59, 0.71],
  topBun: [0.72, 0.82],
} as const;

export const BURGER_ASSEMBLED = 0.84;

const R_BUN = 1.28;
const H_BOTTOM = 0.42;
// Rest heights leave clearance for each layer's surface relief so nothing intersects.
const Y = {
  patty: H_BOTTOM + 0.165,
  cheese: H_BOTTOM + 0.355,
  lettuce: H_BOTTOM + 0.41,
  tomato: H_BOTTOM + 0.51,
  onion: H_BOTTOM + 0.57,
  pickle: H_BOTTOM + 0.58,
  sauce: H_BOTTOM + 0.61,
  topBun: H_BOTTOM + 0.72,
};

function useBurgerAssets(lowQuality: boolean) {
  return useMemo(() => {
    const rand = mulberry32(42);
    const patty = pattyTextures();
    const bunTop = bunTopTexture();
    const crumb = bunCrumbTexture();

    const bunMat = new THREE.MeshPhysicalMaterial({
      map: bunTop,
      roughness: 0.5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.5,
      sheen: 0.35,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color("#ffd8a0"),
    });
    const bunSideMat = new THREE.MeshPhysicalMaterial({
      map: bunSideTexture(),
      roughness: 0.5,
      clearcoat: 0.3,
      clearcoatRoughness: 0.5,
      sheen: 0.3,
      sheenColor: new THREE.Color("#ffd8a0"),
    });
    const crumbMat = new THREE.MeshStandardMaterial({ map: crumb, roughness: 0.95 });
    const pattyTopMat = new THREE.MeshStandardMaterial({ map: patty.map, bumpMap: patty.bump, bumpScale: 2.2, roughness: 0.58 });
    const pattySideMat = new THREE.MeshStandardMaterial({ map: patty.side, bumpMap: crispyTextures().bump, bumpScale: 3, roughness: 0.7 });
    const cheeseMat = new THREE.MeshPhysicalMaterial({
      map: cheeseTexture(),
      roughness: 0.3,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
      side: THREE.DoubleSide,
    });
    const lettuceMat = new THREE.MeshPhysicalMaterial({
      map: lettuceTexture(),
      roughness: 0.48,
      clearcoat: 0.35,
      clearcoatRoughness: 0.4,
      sheen: 0.5,
      sheenColor: new THREE.Color("#e2f7b0"),
      side: THREE.DoubleSide,
    });
    const tomatoSkin = new THREE.MeshPhysicalMaterial({ color: "#b3170c", roughness: 0.22, clearcoat: 0.9 });
    const tomatoFace = new THREE.MeshPhysicalMaterial({ map: tomatoTexture(), roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2 });
    const onionMat = new THREE.MeshPhysicalMaterial({
      color: "#c58bbd",
      roughness: 0.32,
      clearcoat: 0.5,
      sheen: 0.5,
      sheenColor: new THREE.Color("#ffffff"),
    });
    const pickleSide = new THREE.MeshPhysicalMaterial({ color: "#4a5918", roughness: 0.3, clearcoat: 0.6 });
    const pickleFace = new THREE.MeshPhysicalMaterial({ map: pickleTexture(), roughness: 0.3, clearcoat: 0.6 });
    const sesameMat = new THREE.MeshStandardMaterial({ color: "#f2e1bb", roughness: 0.55 });
    const mayoMat = new THREE.MeshPhysicalMaterial({
      color: "#fff6e4",
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      sheen: 0.25,
    });
    const bottleMat = new THREE.MeshPhysicalMaterial({ color: "#f6f2ea", roughness: 0.32, clearcoat: 0.4 });
    const capMat = new THREE.MeshStandardMaterial({ color: "#d7262e", roughness: 0.4 });

    const cheeseGeo = new THREE.PlaneGeometry(2.3, 2.3, lowQuality ? 24 : 44, lowQuality ? 24 : 44);
    cheeseGeo.rotateX(-Math.PI / 2);
    const cheeseBase = new Float32Array(cheeseGeo.attributes.position.array as Float32Array);

    // Sesame seeds sampled across the dome, each oriented to the surface.
    const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), sesameMat, lowQuality ? 70 : 130);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const H_TOP = 0.95;
    const surf = (th: number) =>
      new THREE.Vector2(R_BUN * 1.02 * Math.pow(Math.sin(th), 0.72), H_TOP * Math.pow(Math.cos(th), 1.25));
    for (let i = 0; i < seeds.count; i++) {
      const th = 0.12 + Math.sqrt(rand()) * 0.95;
      const phi = rand() * Math.PI * 2;
      const p = surf(th);
      const p2 = surf(th + 0.01);
      const tangent = new THREE.Vector2(p2.x - p.x, p2.y - p.y).normalize();
      const n = new THREE.Vector3(Math.cos(phi) * -tangent.y, tangent.x, Math.sin(phi) * -tangent.y).normalize();
      if (n.y < 0) n.negate();
      q.setFromUnitVectors(up, n);
      const spin = new THREE.Quaternion().setFromAxisAngle(n, rand() * Math.PI);
      q.premultiply(spin);
      m.compose(
        new THREE.Vector3(Math.cos(phi) * p.x, p.y + 0.004, Math.sin(phi) * p.x),
        q,
        new THREE.Vector3(0.034, 0.016, 0.062),
      );
      seeds.setMatrixAt(i, m);
    }
    seeds.instanceMatrix.needsUpdate = true;

    const tomatoes = [0.3, 2.4, 4.5].map((a, i) => ({
      x: Math.cos(a) * 0.52,
      z: Math.sin(a) * 0.52,
      rot: rand() * 0.06 - 0.03,
      delay: i * 0.012,
    }));
    const onions = Array.from({ length: 5 }, (_, i) => {
      const a = rand() * Math.PI * 2;
      const r = rand() * 0.55;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, radius: 0.28 + rand() * 0.22, delay: i * 0.008 };
    });
    const pickles = Array.from({ length: 4 }, (_, i) => {
      const a = (i / 4) * Math.PI * 2 + 0.7;
      return { x: Math.cos(a) * 0.62, z: Math.sin(a) * 0.62, delay: i * 0.01 };
    });

    // Mayo spiral, drawn progressively as the sauce is applied.
    const spiralPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const a = t * Math.PI * 2 * 2.7;
      const r = (0.98 - 0.82 * t) * (1 + Math.sin(t * 37) * 0.04);
      spiralPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(t * 50) * 0.01 + t * 0.03, Math.sin(a) * r));
    }
    const spiral = new THREE.CatmullRomCurve3(spiralPts);
    const tubular = lowQuality ? 220 : 420;
    const radial = 10;
    const sauceGeo = new THREE.TubeGeometry(spiral, tubular, 0.036, radial, false);
    // A piped bead is never perfectly even: vary its thickness along the path.
    {
      const pos = sauceGeo.attributes.position;
      const c = new THREE.Vector3();
      const v = new THREE.Vector3();
      for (let i = 0; i <= tubular; i++) {
        spiral.getPointAt(i / tubular, c);
        const k = 0.78 + 0.38 * (0.5 + 0.5 * Math.sin(i * 0.11) * Math.cos(i * 0.037));
        for (let j = 0; j <= radial; j++) {
          const idx = i * (radial + 1) + j;
          v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(k);
          v.y *= 0.8;
          pos.setXYZ(idx, c.x + v.x, c.y + v.y, c.z + v.z);
        }
      }
      sauceGeo.computeVertexNormals();
    }

    return {
      bunMat,
      bunSideMat,
      crumbMat,
      pattyMats: [pattySideMat, pattyTopMat, pattyTopMat],
      cheeseMat,
      lettuceMat,
      tomatoMats: [tomatoSkin, tomatoFace, tomatoFace],
      onionMat,
      pickleMats: [pickleSide, pickleFace, pickleFace],
      mayoMat,
      bottleMat,
      capMat,
      bottomGeo: bunBottomGeometry(R_BUN, H_BOTTOM),
      topGeo: bunTopGeometry(R_BUN * 1.02, H_TOP),
      crumbGeo: new THREE.CircleGeometry(R_BUN * 0.965, 72).rotateX(-Math.PI / 2),
      crumbTopGeo: new THREE.CircleGeometry(R_BUN * 0.985, 72).rotateX(Math.PI / 2),
      pattyGeo: pattyGeometry(1.34, 0.3),
      cheeseGeo,
      cheeseBase,
      lettuceGeo: lettuceGeometry(1.5),
      tomatoGeo: new THREE.CylinderGeometry(0.6, 0.6, 0.085, 48),
      pickleGeo: new THREE.CylinderGeometry(0.27, 0.27, 0.035, 32),
      seeds,
      tomatoes,
      onions,
      pickles,
      spiral,
      sauceGeo,
      sauceIndexPerSeg: radial * 6,
      tubular,
    };
  }, [lowQuality]);
}

function meltCheese(geo: THREE.BufferGeometry, base: Float32Array, m: number) {
  const arr = geo.attributes.position.array as Float32Array;
  for (let i = 0; i < arr.length; i += 3) {
    const x = base[i];
    const z = base[i + 2];
    const dist = Math.hypot(x, z);
    const over = Math.max(0, dist - 1.22);
    const shrink = 1 - m * 0.14 * over;
    arr[i] = x * shrink;
    arr[i + 1] = -m * (over * over * 1.3 + over * 0.32) - m * 0.004;
    arr[i + 2] = z * shrink;
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
}

export function Burger({
  pRef,
  staticProgress = BURGER_ASSEMBLED,
  lowQuality = false,
}: {
  pRef?: React.RefObject<number>;
  staticProgress?: number;
  lowQuality?: boolean;
}) {
  const a = useBurgerAssets(lowQuality);
  const bottom = useRef<THREE.Group>(null);
  const patty = useRef<THREE.Mesh>(null);
  const cheese = useRef<THREE.Mesh>(null);
  const lettuce = useRef<THREE.Mesh>(null);
  const tomatoes = useRef<THREE.Group>(null);
  const onions = useRef<THREE.Group>(null);
  const pickles = useRef<THREE.Group>(null);
  const sauce = useRef<THREE.Mesh>(null);
  const bottle = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const top = useRef<THREE.Group>(null);
  const lastMelt = useRef(-1);
  const tip = useMemo(() => new THREE.Vector3(), []);

  const apply = (p: number) => {
    const T = BURGER_TIMELINE;
    const drop = (obj: THREE.Object3D | null, range: readonly [number, number], restY: number, height = 4.2, wobble = 0.22, delay = 0) => {
      if (!obj) return;
      const t = seg(p, range[0] + delay, range[1] + delay);
      obj.visible = p > range[0] + delay;
      obj.position.y = restY + dropOffset(t, height);
      const e = easeOutCubic(t);
      obj.rotation.z = (1 - e) * wobble;
      obj.rotation.x = (1 - e) * wobble * -0.6;
    };
    drop(bottom.current, T.bottomBun, 0, 4.4, 0.18);
    drop(patty.current, T.patty, Y.patty, 4.2, 0.3);
    drop(cheese.current, T.cheese, Y.cheese, 3.6, 0.35);
    drop(lettuce.current, T.lettuce, Y.lettuce, 3.8, 0.3);
    tomatoes.current?.children.forEach((c, i) => drop(c, T.tomato, 0, 3.8, 0.4, a.tomatoes[i].delay));
    if (tomatoes.current) tomatoes.current.visible = p > T.tomato[0];
    onions.current?.children.forEach((c, i) => drop(c, T.onion, 0, 3.6, 0.5, a.onions[i].delay));
    if (onions.current) onions.current.visible = p > T.onion[0];
    pickles.current?.children.forEach((c, i) => drop(c, T.pickle, 0, 3.6, 0.5, a.pickles[i].delay));
    if (pickles.current) pickles.current.visible = p > T.pickle[0];
    drop(top.current, T.topBun, Y.topBun, 4.6, 0.16);

    const melt = seg(p, T.melt[0], T.melt[1]);
    if (cheese.current && Math.abs(melt - lastMelt.current) > 0.004) {
      meltCheese(a.cheeseGeo, a.cheeseBase, melt);
      lastMelt.current = melt;
    }

    // Sauce: the spiral grows while a squeeze bottle tracks the tip with a falling stream.
    const s = seg(p, T.sauce[0], T.sauce[1]);
    if (sauce.current) {
      sauce.current.visible = s > 0.001;
      const segs = Math.floor(s * a.tubular);
      a.sauceGeo.setDrawRange(0, segs * a.sauceIndexPerSeg);
    }
    const bottleIn = seg(p, T.sauce[0] - 0.025, T.sauce[0]);
    const bottleOut = seg(p, T.sauce[1], T.sauce[1] + 0.025);
    const show = bottleIn * (1 - bottleOut);
    if (bottle.current && stream.current) {
      a.spiral.getPointAt(Math.min(0.999, Math.max(0.001, s)), tip);
      bottle.current.visible = show > 0.01;
      bottle.current.position.set(tip.x, Y.sauce + 1.15 + (1 - show) * 2.2, tip.z);
      bottle.current.rotation.z = Math.sin(p * 400) * 0.02;
      const pouring = s > 0 && s < 1 && show > 0.95;
      stream.current.visible = pouring;
      stream.current.position.set(tip.x, Y.sauce + 0.28, tip.z);
    }
  };

  useLayoutEffect(() => {
    apply(pRef ? pRef.current : staticProgress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staticProgress, a]);

  useFrame(() => {
    if (pRef) apply(pRef.current);
  });

  return (
    <group>
      <group ref={bottom}>
        <mesh geometry={a.bottomGeo} material={a.bunSideMat} />
        <mesh geometry={a.crumbGeo} material={a.crumbMat} position-y={H_BOTTOM + 0.002} rotation-x={Math.PI} />
      </group>
      <mesh ref={patty} geometry={a.pattyGeo} material={a.pattyMats} />
      <mesh ref={cheese} geometry={a.cheeseGeo} material={a.cheeseMat} rotation-y={0.35} />
      <mesh ref={lettuce} geometry={a.lettuceGeo} material={a.lettuceMat} />
      <group ref={tomatoes}>
        {a.tomatoes.map((t, i) => (
          <group key={i} position={[t.x, 0, t.z]}>
            <mesh geometry={a.tomatoGeo} material={a.tomatoMats} position-y={Y.tomato} rotation={[t.rot, i, t.rot]} />
          </group>
        ))}
      </group>
      <group ref={onions}>
        {a.onions.map((o, i) => (
          <group key={i} position={[o.x, 0, o.z]}>
            <mesh material={a.onionMat} position-y={Y.onion} rotation-x={Math.PI / 2} scale={[1, 1, 0.6]}>
              <torusGeometry args={[o.radius, 0.034, 10, 48]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={pickles}>
        {a.pickles.map((k, i) => (
          <group key={i} position={[k.x, 0, k.z]}>
            <mesh geometry={a.pickleGeo} material={a.pickleMats} position-y={Y.pickle} rotation={[0.04 * i, i, -0.03 * i]} />
          </group>
        ))}
      </group>
      <mesh ref={sauce} geometry={a.sauceGeo} material={a.mayoMat} position-y={Y.sauce} />
      <group ref={bottle}>
        <mesh material={a.bottleMat} position-y={-0.42} rotation-x={Math.PI}>
          <coneGeometry args={[0.1, 0.42, 24]} />
        </mesh>
        <mesh material={a.bottleMat} position-y={0.5}>
          <cylinderGeometry args={[0.36, 0.34, 1.4, 32]} />
        </mesh>
        <mesh material={a.capMat} position-y={-0.15}>
          <cylinderGeometry args={[0.2, 0.34, 0.16, 32]} />
        </mesh>
      </group>
      <mesh ref={stream} material={a.mayoMat}>
        <cylinderGeometry args={[0.03, 0.045, 0.56, 12]} />
      </mesh>
      <group ref={top}>
        <mesh geometry={a.topGeo} material={a.bunMat} />
        <mesh geometry={a.crumbTopGeo} material={a.crumbMat} position-y={-0.049} />
        <primitive object={a.seeds} />
      </group>
    </group>
  );
}
