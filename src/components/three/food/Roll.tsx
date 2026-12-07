"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { bowlGeometry, deformDisc, discGrid, displace, lumpGeometry, tawaGeometry } from "../geometry";
import { dropOffset, easeInOutCubic, easeOutCubic, lerp, mulberry32, seg } from "../noise";
import {
  botiTexture,
  crispyTextures,
  flourTexture,
  metalTexture,
  parathaTextures,
  seekhTexture,
  softSpriteTexture,
  stoneTexture,
  woodTexture,
} from "../textures";

export const ROLL_STATIONS = { A: -3.6, B: 0, C: 3.6 };
export const ROLL_TIMELINE = {
  rolling: [0.045, 0.145],
  toTawa: [0.155, 0.215],
  oil: [0.235, 0.275],
  cook: [0.225, 0.39],
  flip: [0.29, 0.33],
  toBoard: [0.4, 0.46],
  fillings: [0.46, 0.585],
  sauces: [0.585, 0.665],
  wrap: [0.67, 0.8],
  final: [0.8, 1],
} as const;

const PARATHA_R = 1.5;
const WRAP_R = 0.5;
const TAWA_Y = 0.2;
const BOARD_TOP = 0.14;

type FillingKind = "crispy" | "boti" | "seekh" | "onion" | "greens" | "generic";
type SauceKind = "mayo" | "green" | "red";

/** Maps the owner's ingredient list (editable in admin) to 3D filling pieces and sauces. */
export function fillingsFromIngredients(ingredients: string[]) {
  const kinds = new Set<FillingKind>();
  const sauces: SauceKind[] = [];
  for (const raw of ingredients) {
    const i = raw.toLowerCase();
    if (/paratha|dough|bread|bun|roti|naan/.test(i)) continue;
    const sauce: SauceKind | null = /mayo|garlic|cream|white sauce/.test(i)
      ? "mayo"
      : /chutney|mint|green|raita|imli/.test(i)
        ? "green"
        : /chil+i|ketchup|hot|red sauce|sriracha|sauce/.test(i)
          ? "red"
          : null;
    if (sauce) {
      if (!sauces.includes(sauce)) sauces.push(sauce);
    } else if (/crisp|zinger|fried|nugget|broast/.test(i)) kinds.add("crispy");
    else if (/seekh|kabab|kebab/.test(i)) kinds.add("seekh");
    else if (/boti|tikka|chicken|beef|mutton|bihari/.test(i)) kinds.add("boti");
    else if (/onion|pyaz/.test(i)) kinds.add("onion");
    else if (/lettuce|cabbage|salad|coriander|cucumber/.test(i)) kinds.add("greens");
    else kinds.add("generic");
  }
  if (kinds.size === 0) kinds.add("boti");
  if (sauces.length === 0) sauces.push("mayo");
  const order: FillingKind[] = ["crispy", "boti", "seekh", "generic", "greens", "onion"];
  return { kinds: order.filter((k) => kinds.has(k)), sauces: sauces.slice(0, 3) };
}

const SAUCE_COLOR: Record<SauceKind, string> = { mayo: "#fff5e1", green: "#5f9a2a", red: "#c2311c" };

type Instance = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; delay: number };

/** Radius of the finished roll at a point along its length (matches deformDisc). */
function rollRadiusAt(z: number) {
  const halfWidth = Math.sqrt(Math.max(0.0001, PARATHA_R * PARATHA_R - z * z));
  return Math.max(0.06, Math.min(WRAP_R, halfWidth / (Math.PI * 1.12)));
}

function pilePositions(count: number, rand: () => number, yMin: number, yMax: number, half: number): Instance[] {
  const list: Instance[] = [];
  for (let i = 0; i < count; i++) {
    const z = lerp(-0.98, 0.98, (i + rand() * 0.8) / count);
    const r = rollRadiusAt(z) - 0.03;
    const top = Math.min(yMax, 2 * r - half - 0.03);
    const y = lerp(Math.min(yMin, top), top, rand());
    const width = Math.sqrt(Math.max(0, r * r - (y - r) * (y - r))) - half;
    list.push({
      x: (rand() * 2 - 1) * Math.max(0.02, width * 0.85),
      y,
      z,
      rx: rand() * Math.PI,
      ry: rand() * Math.PI,
      rz: rand() * Math.PI,
      s: 0.85 + rand() * 0.35,
      delay: rand() * 0.5,
    });
  }
  return list;
}

function useFillingAssets(ingredients: string[], lowQuality: boolean) {
  const key = ingredients.join("|");
  return useMemo(() => {
    const { kinds, sauces } = fillingsFromIngredients(key ? key.split("|") : []);
    const rand = mulberry32(7);
    const crispy = crispyTextures();
    const groups: { kind: FillingKind; mesh: THREE.InstancedMesh; items: Instance[] }[] = [];
    const per = lowQuality ? 9 : 14;
    for (const kind of kinds) {
      let geo: THREE.BufferGeometry;
      let mat: THREE.Material;
      let items: Instance[];
      if (kind === "crispy" || kind === "generic") {
        geo = lumpGeometry(0.22, 0.13, 0.17, 3, 0.03);
        mat = new THREE.MeshStandardMaterial({
          map: crispy.map,
          bumpMap: crispy.bump,
          bumpScale: 3,
          roughness: 0.72,
          color: kind === "generic" ? "#c9a37a" : "#ffffff",
        });
        items = pilePositions(per, rand, 0.1, 0.34, 0.11);
      } else if (kind === "boti") {
        geo = lumpGeometry(0.17, 0.15, 0.17, 5, 0.025);
        mat = new THREE.MeshPhysicalMaterial({ map: botiTexture(), roughness: 0.5, clearcoat: 0.35 });
        items = pilePositions(per, rand, 0.1, 0.36, 0.09);
      } else if (kind === "seekh") {
        geo = displace(new THREE.CapsuleGeometry(0.075, 1.5, 6, 14).rotateX(Math.PI / 2), 0.012, 6, 8);
        mat = new THREE.MeshStandardMaterial({ map: seekhTexture(), roughness: 0.6 });
        items = [-0.11, 0.12].map((x, i) => ({ x, y: 0.12 + i * 0.05, z: 0, rx: 0, ry: (rand() - 0.5) * 0.12, rz: 0, s: 1, delay: i * 0.4 }));
      } else if (kind === "onion") {
        geo = new THREE.TorusGeometry(0.11, 0.018, 6, 20, Math.PI * 1.25);
        mat = new THREE.MeshPhysicalMaterial({ color: "#d79bcd", roughness: 0.3, clearcoat: 0.6, sheen: 0.5 });
        items = pilePositions(per, rand, 0.36, 0.44, 0.12);
      } else {
        geo = new THREE.BoxGeometry(0.26, 0.012, 0.045);
        mat = new THREE.MeshStandardMaterial({ color: "#6fae3a", roughness: 0.5 });
        items = pilePositions(per + 4, rand, 0.34, 0.42, 0.12);
      }
      const mesh = new THREE.InstancedMesh(geo, mat, items.length);
      mesh.frustumCulled = false;
      groups.push({ kind, mesh, items });
    }

    const sauceTubes = sauces.map((s, i) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 160; k++) {
        const t = k / 160;
        const z = lerp(-1.0, 1.0, t);
        const amp = 0.17 * (0.85 + 0.15 * Math.sin(t * 13 + i));
        pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 13 + i * 1.9) * amp, 0.4 + i * 0.012 + Math.sin(t * 31) * 0.01, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubular = lowQuality ? 200 : 380;
      const geo = new THREE.TubeGeometry(curve, tubular, 0.017, 6, false);
      const mat = new THREE.MeshPhysicalMaterial({ color: SAUCE_COLOR[s], roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12 });
      return { kind: s, curve, geo, mat, tubular, perSeg: 6 * 6 };
    });

    return { groups, sauceTubes };
  }, [key, lowQuality]);
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();

function placeInstances(mesh: THREE.InstancedMesh, items: Instance[], t: number) {
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const local = seg(t, it.delay * 0.5, it.delay * 0.5 + 0.5);
    const off = dropOffset(local, 2.6);
    const e = easeOutCubic(local);
    tmpE.set(it.rx + (1 - e) * 1.5, it.ry, it.rz + (1 - e) * 1.2);
    tmpQ.setFromEuler(tmpE);
    tmpP.set(it.x, it.y + off, it.z);
    const s = local <= 0 ? 0.0001 : it.s;
    tmpS.set(s, s, s);
    tmpM.compose(tmpP, tmpQ, tmpS);
    mesh.setMatrixAt(i, tmpM);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function useParathaMaterial(lowQuality: boolean, initialCook = 0) {
  return useMemo(() => {
    const { rawMap, cookedMap, bump } = parathaTextures();
    const uniforms = { uRaw: { value: rawMap }, uCook: { value: initialCook } };
    const mat = new THREE.MeshStandardMaterial({
      map: cookedMap,
      bumpMap: bump,
      bumpScale: lowQuality ? 1 : 2,
      roughness: initialCook > 0.5 ? 0.5 : 0.8,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRaw = uniforms.uRaw;
      shader.uniforms.uCook = uniforms.uCook;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uRaw;\nuniform float uCook;")
        .replace(
          "#include <map_fragment>",
          `#ifdef USE_MAP
            vec4 jbCooked = texture2D( map, vMapUv );
            vec4 jbRaw = texture2D( uRaw, vMapUv );
            diffuseColor *= mix( jbRaw, jbCooked, uCook );
          #endif`,
        );
    };
    return { mat, uniforms };
  }, [lowQuality, initialCook]);
}

/** Filling pile + sauces, used both in the cooking scene and the finished roll. */
function Fillings({
  assets,
  fillT,
  sauceT,
}: {
  assets: ReturnType<typeof useFillingAssets>;
  fillT: number;
  sauceT: number;
}) {
  useLayoutEffect(() => {
    const n = assets.groups.length;
    assets.groups.forEach((g, i) => {
      const start = n > 1 ? (i / n) * 0.55 : 0;
      placeInstances(g.mesh, g.items, seg(fillT, start, start + 0.45 + 0.55 / Math.max(1, n)));
    });
    const m = assets.sauceTubes.length;
    assets.sauceTubes.forEach((s, i) => {
      const local = seg(sauceT, i / m, (i + 1) / m);
      s.geo.setDrawRange(0, Math.floor(local * s.tubular) * s.perSeg);
    });
  }, [assets, fillT, sauceT]);
  return (
    <group>
      {assets.groups.map((g) => (
        <primitive key={g.kind} object={g.mesh} />
      ))}
      {assets.sauceTubes.map((s) => (
        <mesh key={s.kind} geometry={s.geo} material={s.mat} />
      ))}
    </group>
  );
}

/** A finished, wrapped giant roll (used by the 3D menu stages). */
export function FinishedRoll({ ingredients, lowQuality = false }: { ingredients: string[]; lowQuality?: boolean }) {
  const disc = useMemo(() => {
    const d = discGrid(PARATHA_R, lowQuality ? 56 : 88);
    deformDisc(d, { wrap: 1, puff: 0.3, wrapRadius: WRAP_R });
    return d;
  }, [lowQuality]);
  const { mat } = useParathaMaterial(lowQuality, 1);
  const fill = useFillingAssets(ingredients, lowQuality);
  return (
    <group>
      <mesh geometry={disc.geo} material={mat} />
      <Fillings assets={fill} fillT={1} sauceT={1} />
    </group>
  );
}

export function RollKitchen({
  pRef,
  ingredients,
  lowQuality = false,
}: {
  pRef: React.RefObject<number>;
  ingredients: string[];
  lowQuality?: boolean;
}) {
  const { A, B, C } = ROLL_STATIONS;
  const T = ROLL_TIMELINE;
  const disc = useMemo(() => discGrid(PARATHA_R, lowQuality ? 56 : 96), [lowQuality]);
  const { mat: parathaMat, uniforms } = useParathaMaterial(lowQuality);
  const fill = useFillingAssets(ingredients, lowQuality);

  const env = useMemo(() => {
    const stone = stoneTexture().clone();
    stone.repeat.set(3, 1.8);
    stone.needsUpdate = true;
    const lightWood = woodTexture("light");
    const metal = metalTexture();
    const doughGeo = displace(new THREE.SphereGeometry(1, 48, 32), 0.03, 2.2, 13);
    const boardGeo = new RoundedBoxGeometry(3.7, 0.14, 2.7, 3, 0.06);
    const pinGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.0, 28).rotateZ(Math.PI / 2);
    const handleGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.36, 16).rotateZ(Math.PI / 2);
    const flames = Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2);
    const steamCount = lowQuality ? 26 : 48;
    const steamGeo = new THREE.BufferGeometry();
    const sp = new Float32Array(steamCount * 3);
    const sc = new Float32Array(steamCount * 3);
    steamGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    steamGeo.setAttribute("color", new THREE.BufferAttribute(sc, 3));
    const rand = mulberry32(99);
    const steamSeeds = Array.from({ length: steamCount }, () => ({
      a: rand() * Math.PI * 2,
      r: Math.sqrt(rand()) * 1.25,
      phase: rand(),
      speed: 0.25 + rand() * 0.2,
      drift: (rand() - 0.5) * 0.6,
    }));
    return {
      counterMat: new THREE.MeshStandardMaterial({ map: stone, roughness: 0.55, metalness: 0.05 }),
      flourMat: new THREE.MeshStandardMaterial({ map: flourTexture(), transparent: true, depthWrite: false, roughness: 1 }),
      doughMat: new THREE.MeshStandardMaterial({ map: parathaTextures().rawMap, roughness: 0.85 }),
      doughGeo,
      pinMat: new THREE.MeshStandardMaterial({ map: lightWood, roughness: 0.6 }),
      pinGeo,
      handleGeo,
      tawaGeo: tawaGeometry(1.95),
      tawaMat: new THREE.MeshStandardMaterial({ map: metal, metalness: 0.85, roughness: 0.42 }),
      burnerMat: new THREE.MeshStandardMaterial({ color: "#1b1b1d", metalness: 0.7, roughness: 0.5 }),
      flameMat: new THREE.MeshBasicMaterial({
        color: "#3f86ff",
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      flames,
      boardGeo,
      boardMat: new THREE.MeshStandardMaterial({ map: lightWood, roughness: 0.62 }),
      oilMat: new THREE.MeshPhysicalMaterial({
        color: "#e9b64a",
        transparent: true,
        opacity: 0.0,
        roughness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        depthWrite: false,
      }),
      ladleMat: new THREE.MeshStandardMaterial({ color: "#c9ccd2", metalness: 0.95, roughness: 0.25 }),
      bowlGeo: bowlGeometry(0.42, 0.22),
      ceramicMat: new THREE.MeshPhysicalMaterial({ color: "#f4efe6", roughness: 0.2, clearcoat: 0.8 }),
      chutneyMat: new THREE.MeshStandardMaterial({ color: "#3a6a16", roughness: 0.6 }),
      pinkOnionMat: new THREE.MeshPhysicalMaterial({ color: "#e48fbf", roughness: 0.3, clearcoat: 0.6 }),
      bottleMat: new THREE.MeshPhysicalMaterial({ color: "#f6f2ea", roughness: 0.32, clearcoat: 0.4 }),
      steamGeo,
      steamSeeds,
      steamMat: new THREE.PointsMaterial({
        map: softSpriteTexture(),
        size: 0.9,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        sizeAttenuation: true,
      }),
    };
  }, [lowQuality]);

  const dough = useRef<THREE.Mesh>(null);
  const pin = useRef<THREE.Group>(null);
  const rollGroup = useRef<THREE.Group>(null);
  const flipGroup = useRef<THREE.Group>(null);
  const fillingGroup = useRef<THREE.Group>(null);
  const oil = useRef<THREE.Mesh>(null);
  const ladle = useRef<THREE.Group>(null);
  const oilStream = useRef<THREE.Mesh>(null);
  const flameGroup = useRef<THREE.Group>(null);
  const heatLight = useRef<THREE.PointLight>(null);
  const garnish = useRef<THREE.Group>(null);
  const bottle = useRef<THREE.Group>(null);
  const cap = useRef<THREE.MeshStandardMaterial>(null);
  const steam = useRef<THREE.Points>(null);
  const last = useRef({ wrap: -1, puff: -1, dir: 0 });
  const fillState = useRef({ fillT: -1, sauceT: -1 });
  const tipV = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const p = pRef.current;
    const time = state.clock.elapsedTime;

    // 1. Dough rolled out into a giant paratha.
    const roll = easeInOutCubic(seg(p, T.rolling[0], T.rolling[1]));
    if (dough.current) {
      dough.current.visible = p < T.rolling[1] + 0.004;
      const sxz = lerp(0.62, PARATHA_R, roll);
      const sy = lerp(0.5, 0.03, roll);
      dough.current.scale.set(sxz, sy, sxz);
      dough.current.position.set(A, sy * 0.98, 0);
    }
    if (pin.current) {
      const engage = seg(p, T.rolling[0] - 0.012, T.rolling[0] + 0.004) * (1 - seg(p, T.rolling[1], T.rolling[1] + 0.02));
      const t = seg(p, T.rolling[0], T.rolling[1]);
      const z = Math.sin(t * Math.PI * 4.5) * 0.85;
      const doughTop = lerp(0.5, 0.03, roll) * 2 * 0.98;
      pin.current.position.set(lerp(A + 0.25, A, engage), lerp(0.11, doughTop + 0.11, engage), lerp(1.95, z, engage));
      pin.current.rotation.set(-z / 0.11, lerp(0.25, 0, engage), 0);
    }

    // 2. Paratha travels to the tawa, cooks, flips, then moves to the board.
    let x = A;
    let y = 0.02;
    const toTawa = easeInOutCubic(seg(p, T.toTawa[0], T.toTawa[1]));
    const toBoard = easeInOutCubic(seg(p, T.toBoard[0], T.toBoard[1]));
    x = lerp(x, B, toTawa);
    y = lerp(y, TAWA_Y + 0.04, toTawa) + Math.sin(toTawa * Math.PI) * 1.1;
    x = lerp(x, C, toBoard);
    y = lerp(y, BOARD_TOP + 0.005, toBoard) + Math.sin(toBoard * Math.PI) * 1.1;
    const fin = easeInOutCubic(seg(p, T.final[0], T.final[0] + 0.12));
    if (rollGroup.current) {
      rollGroup.current.visible = p >= T.rolling[1] - 0.004;
      rollGroup.current.position.set(x, y + fin * 0.02, 0);
      // Three-quarter hero angle: the length of the roll plus its filled end.
      rollGroup.current.rotation.set(0, -fin * 0.15 + (p > T.final[0] ? Math.sin(time * 0.4) * 0.05 * fin : 0), 0);
    }
    const flip = easeInOutCubic(seg(p, T.flip[0], T.flip[1]));
    const flipped = flip > 0.5;
    if (flipGroup.current) {
      flipGroup.current.rotation.x = Math.PI * flip;
      flipGroup.current.position.y = Math.sin(flip * Math.PI) * 0.7;
    }

    const cook = easeInOutCubic(seg(p, T.cook[0], T.cook[1]));
    uniforms.uCook.value = cook;
    parathaMat.roughness = lerp(0.82, 0.48, seg(p, T.oil[0], T.cook[1]));
    const puff = Math.sin(seg(p, T.cook[0] + 0.02, T.cook[1]) * Math.PI) * 0.9;
    const wrap = easeInOutCubic(seg(p, T.wrap[0], T.wrap[1]));
    // Once flipped the mesh is upside down, so curling "up" means local -y.
    const dir = flipped ? -1 : 1;
    const lw = last.current;
    if (Math.abs(lw.wrap - wrap) > 0.002 || Math.abs(lw.puff - puff) > 0.01 || lw.dir !== dir) {
      deformDisc(disc, { wrap, puff, dir, wrapRadius: WRAP_R });
      lw.wrap = wrap;
      lw.puff = puff;
      lw.dir = dir;
    }

    // Oil pour and glossy spread on the tawa.
    const oilT = seg(p, T.oil[0], T.oil[1]);
    const oilVisible = p > T.oil[0] - 0.01 && p < T.flip[0];
    if (ladle.current && oilStream.current) {
      const ladleIn = seg(p, T.oil[0] - 0.015, T.oil[0]) * (1 - seg(p, T.oil[1], T.oil[1] + 0.015));
      ladle.current.visible = ladleIn > 0.01;
      ladle.current.position.set(0.25, TAWA_Y + 1.25 + (1 - ladleIn) * 1.5, -0.2);
      ladle.current.rotation.z = lerp(0, -0.9, Math.min(1, oilT * 3));
      oilStream.current.visible = oilT > 0.05 && oilT < 0.95;
    }
    if (oil.current) {
      oil.current.visible = oilVisible;
      const r = easeOutCubic(oilT) * 1.25 + 0.001;
      oil.current.scale.set(r, 1, r);
      (oil.current.material as THREE.MeshPhysicalMaterial).opacity = 0.42 * Math.min(1, oilT * 4) * (1 - seg(p, T.flip[0] - 0.02, T.flip[0]));
    }

    // Gas flames and heat glow under the tawa.
    const heat = seg(p, 0.13, 0.2) * (1 - seg(p, T.toBoard[1], T.toBoard[1] + 0.05));
    if (flameGroup.current) {
      flameGroup.current.visible = heat > 0.01;
      flameGroup.current.children.forEach((f, i) => {
        const flick = 0.75 + Math.sin(time * 18 + i * 1.7) * 0.15 + Math.sin(time * 7.3 + i) * 0.1;
        f.scale.set(1, flick * heat, 1);
      });
    }
    if (heatLight.current) heatLight.current.intensity = heat * (5 + Math.sin(time * 11) * 0.8);

    // Steam rising while it cooks.
    const steamAmt = seg(p, T.cook[0], T.cook[0] + 0.04) * (1 - seg(p, T.cook[1], T.toBoard[1]));
    if (steam.current) {
      steam.current.visible = steamAmt > 0.01;
      if (steam.current.visible) {
        const pos = env.steamGeo.attributes.position.array as Float32Array;
        const col = env.steamGeo.attributes.color.array as Float32Array;
        env.steamSeeds.forEach((s, i) => {
          const f = (time * s.speed + s.phase) % 1;
          pos[i * 3] = B + Math.cos(s.a) * s.r + f * s.drift;
          pos[i * 3 + 1] = TAWA_Y + 0.1 + f * 2.2;
          pos[i * 3 + 2] = Math.sin(s.a) * s.r * 0.7;
          const alpha = Math.sin(f * Math.PI) * 0.16 * steamAmt;
          col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = alpha;
        });
        env.steamGeo.attributes.position.needsUpdate = true;
        env.steamGeo.attributes.color.needsUpdate = true;
      }
    }

    // 3. Fillings drop in, sauces zig-zag across.
    const fillT = seg(p, T.fillings[0], T.fillings[1]);
    const sauceT = seg(p, T.sauces[0], T.sauces[1]);
    if (fillingGroup.current) fillingGroup.current.visible = p > T.fillings[0];
    const fs = fillState.current;
    if (Math.abs(fs.fillT - fillT) > 0.001 || Math.abs(fs.sauceT - sauceT) > 0.001) {
      const n = fill.groups.length;
      fill.groups.forEach((g, i) => {
        const start = n > 1 ? (i / n) * 0.55 : 0;
        placeInstances(g.mesh, g.items, seg(fillT, start, start + 0.45 + 0.55 / Math.max(1, n)));
      });
      const m = fill.sauceTubes.length;
      fill.sauceTubes.forEach((s, i) => {
        const local = seg(sauceT, i / m, (i + 1) / m);
        s.geo.setDrawRange(0, Math.floor(local * s.tubular) * s.perSeg);
      });
      fs.fillT = fillT;
      fs.sauceT = sauceT;
    }
    if (bottle.current) {
      const m = fill.sauceTubes.length;
      const show = seg(p, T.sauces[0] - 0.02, T.sauces[0]) * (1 - seg(p, T.sauces[1], T.sauces[1] + 0.02));
      bottle.current.visible = show > 0.01;
      if (bottle.current.visible && m > 0) {
        const idx = Math.min(m - 1, Math.floor(sauceT * m));
        const local = Math.min(0.999, Math.max(0.001, sauceT * m - idx));
        fill.sauceTubes[idx].curve.getPointAt(local, tipV);
        bottle.current.position.set(C + tipV.x, BOARD_TOP + tipV.y + 0.95 + (1 - show) * 2, tipV.z);
        if (cap.current) cap.current.color.set(SAUCE_COLOR[fill.sauceTubes[idx].kind] === "#fff5e1" ? "#d7262e" : SAUCE_COLOR[fill.sauceTubes[idx].kind]);
      }
    }

    if (garnish.current) {
      const g = easeOutCubic(seg(p, T.final[0], T.final[0] + 0.08));
      garnish.current.visible = g > 0.01;
      garnish.current.scale.setScalar(Math.max(0.001, g));
    }
  });

  const onionRings = useMemo(() => {
    const rand = mulberry32(3);
    return Array.from({ length: 9 }, () => ({ x: (rand() - 0.5) * 0.5, z: (rand() - 0.5) * 0.4, r: 0.08 + rand() * 0.07, rx: Math.PI / 2 + (rand() - 0.5) * 0.6, rz: rand() }));
  }, []);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={env.counterMat} receiveShadow>
        <planeGeometry args={[20, 11]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[A, 0.003, 0]} material={env.flourMat}>
        <circleGeometry args={[2.3, 64]} />
      </mesh>

      <mesh ref={dough} geometry={env.doughGeo} material={env.doughMat} />
      <group ref={pin}>
        <mesh geometry={env.pinGeo} material={env.pinMat} />
        <mesh geometry={env.handleGeo} material={env.pinMat} position-x={1.17} />
        <mesh geometry={env.handleGeo} material={env.pinMat} position-x={-1.17} />
      </group>

      <group position={[B, 0, 0]}>
        <mesh material={env.burnerMat} position-y={0.06} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.6, 0.06, 12, 48]} />
        </mesh>
        <group ref={flameGroup} position-y={0.08}>
          {env.flames.map((a, i) => (
            <mesh key={i} material={env.flameMat} position={[Math.cos(a) * 0.6, 0.07, Math.sin(a) * 0.6]}>
              <coneGeometry args={[0.04, 0.16, 10]} />
            </mesh>
          ))}
        </group>
        <pointLight ref={heatLight} color="#ff7a2a" intensity={0} distance={4} position={[0, 0.12, 0]} />
        <mesh geometry={env.tawaGeo} material={env.tawaMat} position-y={TAWA_Y - 0.03} />
        <mesh ref={oil} material={env.oilMat} position-y={TAWA_Y + 0.05} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[1, 48]} />
        </mesh>
        <group ref={ladle}>
          <mesh material={env.ladleMat} rotation-x={Math.PI}>
            <sphereGeometry args={[0.18, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={env.ladleMat} position={[0.7, 0.18, 0]} rotation-z={-0.35}>
            <cylinderGeometry args={[0.022, 0.022, 1.4, 8]} />
          </mesh>
        </group>
        <mesh ref={oilStream} position={[0.1, TAWA_Y + 0.62, -0.2]} material={env.oilMat}>
          <cylinderGeometry args={[0.012, 0.02, 1.1, 8]} />
        </mesh>
      </group>

      <mesh geometry={env.boardGeo} material={env.boardMat} position={[C, 0.07, 0]} rotation-y={0.04} />
      <group ref={garnish} position={[C, BOARD_TOP, 0]}>
        <group position={[-1.3, 0, 0.85]}>
          <mesh geometry={env.bowlGeo} material={env.ceramicMat} />
          <mesh material={env.chutneyMat} position-y={0.17} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.36, 32]} />
          </mesh>
        </group>
        <group position={[1.35, 0.02, 0.8]}>
          {onionRings.map((o, i) => (
            <mesh key={i} material={env.pinkOnionMat} position={[o.x, 0.02 + i * 0.012, o.z]} rotation={[o.rx, 0, o.rz]}>
              <torusGeometry args={[o.r, 0.016, 8, 28]} />
            </mesh>
          ))}
        </group>
      </group>

      <group ref={rollGroup}>
        <group ref={flipGroup}>
          <mesh geometry={disc.geo} material={parathaMat} />
        </group>
        <group ref={fillingGroup}>
          {fill.groups.map((g) => (
            <primitive key={g.kind} object={g.mesh} />
          ))}
          {fill.sauceTubes.map((s) => (
            <mesh key={s.kind} geometry={s.geo} material={s.mat} />
          ))}
        </group>
      </group>

      <group ref={bottle}>
        <mesh material={env.bottleMat} position-y={-0.36} rotation-x={Math.PI}>
          <coneGeometry args={[0.08, 0.34, 20]} />
        </mesh>
        <mesh material={env.bottleMat} position-y={0.42}>
          <cylinderGeometry args={[0.3, 0.28, 1.2, 28]} />
        </mesh>
        <mesh position-y={-0.13}>
          <cylinderGeometry args={[0.17, 0.28, 0.14, 28]} />
          <meshStandardMaterial ref={cap} color="#d7262e" roughness={0.4} />
        </mesh>
      </group>

      <points ref={steam} geometry={env.steamGeo} material={env.steamMat} frustumCulled={false} />
    </group>
  );
}
