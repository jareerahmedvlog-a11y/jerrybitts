import * as THREE from "three";
import { clamp01, createNoise, hex, mixRGB, smoothstep, type RGB } from "./noise";

// Procedural food textures, generated once per page and cached.
// Every surface gets real colour variation and (where it matters) a bump map,
// so lighting picks up crumb, char, grill marks and flaky layers.

const cache = new Map<string, THREE.Texture>();
let lowQuality = false;
export function setTextureQuality(low: boolean) {
  lowQuality = low;
}
const sized = (n: number) => (lowQuality ? Math.max(128, n / 2) : n);

type Painter = (u: number, v: number, out: RGB) => number | void;

function build(key: string, size: number, paint: Painter, opts: { srgb?: boolean } = {}) {
  const k = `${key}:${size}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const out: RGB = [0, 0, 0];
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const a = paint(u, v, out);
      const i = (y * size + x) * 4;
      d[i] = out[0];
      d[i + 1] = out[1];
      d[i + 2] = out[2];
      d[i + 3] = a === undefined ? 255 : a;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  cache.set(k, tex);
  return tex;
}

const scale = (c: RGB, s: number, out: RGB) => {
  out[0] = c[0] * s;
  out[1] = c[1] * s;
  out[2] = c[2] * s;
  return out;
};
const gray = (out: RGB, g: number) => {
  const x = clamp01(g) * 255;
  out[0] = out[1] = out[2] = x;
};
const radial = (u: number, v: number) => Math.hypot(u - 0.5, v - 0.5) * 2;

// ---------- Burger ----------

export function bunTopTexture() {
  const { fbm, noise } = createNoise(11);
  const crown = hex("#9c4f17");
  const mid = hex("#c27a2b");
  const edge = hex("#dfa95d");
  const pale = hex("#f0d49b");
  const tmp: RGB = [0, 0, 0];
  return build("bunTop", sized(512), (u, v, out) => {
    const d = radial(u, v);
    if (d < 0.55) mixRGB(crown, mid, d / 0.55, tmp);
    else if (d < 0.86) mixRGB(mid, edge, (d - 0.55) / 0.31, tmp);
    else mixRGB(edge, pale, clamp01((d - 0.86) / 0.14), tmp);
    const n = fbm(u * 7, v * 7);
    const m = noise(u * 34, v * 34);
    scale(tmp, 0.84 + (n - 0.5) * 0.38 + (m - 0.5) * 0.1, out);
  });
}

/** Bottom bun sides, mapped along the lathe profile (underside → side → cut edge). */
export function bunSideTexture() {
  const { fbm, noise } = createNoise(13);
  const under = hex("#94582a");
  const side = hex("#c4843c");
  const upper = hex("#dba45e");
  const edge = hex("#ecc98f");
  const tmp: RGB = [0, 0, 0];
  return build("bunSide", sized(256), (u, v, out) => {
    const t = 1 - v; // canvas rows are flipped relative to UV v
    if (t < 0.3) mixRGB(under, side, smoothstep(0.1, 0.3, t), tmp);
    else if (t < 0.7) mixRGB(side, upper, (t - 0.3) / 0.4, tmp);
    else mixRGB(upper, edge, smoothstep(0.72, 0.86, t), tmp);
    scale(tmp, 0.88 + fbm(u * 18, t * 6) * 0.22 + (noise(u * 120, t * 40) - 0.5) * 0.06, out);
  });
}

export function bunCrumbTexture() {
  const { fbm, noise } = createNoise(12);
  const crumb = hex("#ecd3a2");
  const toast = hex("#c98a43");
  const crust = hex("#b06d2c");
  const pore = hex("#c7a26c");
  const tmp: RGB = [0, 0, 0];
  return build("bunCrumb", sized(512), (u, v, out) => {
    const d = radial(u, v);
    mixRGB(crumb, toast, smoothstep(0.35, 0.8, fbm(u * 5, v * 5)) * 0.65, tmp);
    const p = noise(u * 110, v * 110);
    if (p > 0.74) mixRGB(tmp, pore, (p - 0.74) * 3, tmp);
    mixRGB(tmp, crust, smoothstep(0.88, 0.98, d), out);
  });
}

export function pattyTextures() {
  const { fbm, noise } = createNoise(21);
  const base = hex("#4b2817");
  const speck = hex("#8d5a33");
  const char = hex("#170d08");
  const tmp: RGB = [0, 0, 0];
  const grill = (u: number, v: number) => {
    const s = (u + v) * 6.2 + fbm(u * 3, v * 3) * 0.9;
    return smoothstep(0.8, 0.96, Math.abs(Math.sin(s * Math.PI)));
  };
  const map = build("pattyTop", sized(512), (u, v, out) => {
    const n = fbm(u * 10, v * 10);
    const m = noise(u * 80, v * 80);
    scale(base, 0.72 + n * 0.55, tmp);
    if (m > 0.78) mixRGB(tmp, speck, (m - 0.78) * 3.5, tmp);
    mixRGB(tmp, char, smoothstep(0.6, 0.75, fbm(u * 4 + 3, v * 4)) * 0.6, tmp);
    mixRGB(tmp, char, grill(u, v) * 0.88, out);
  });
  const bump = build(
    "pattyBump",
    sized(512),
    (u, v, out) => {
      gray(out, fbm(u * 10, v * 10) * 0.45 + noise(u * 80, v * 80) * 0.45 - grill(u, v) * 0.35 + 0.2);
    },
    { srgb: false },
  );
  const side = build("pattySide", sized(256), (u, v, out) => {
    const n = fbm(u * 24, v * 5);
    const m = noise(u * 140, v * 30);
    scale(base, 0.7 + n * 0.5, tmp);
    if (m > 0.75) mixRGB(tmp, speck, (m - 0.75) * 3, tmp);
    mixRGB(tmp, char, smoothstep(0.62, 0.8, fbm(u * 9 + 7, v * 3)) * 0.55, out);
  });
  return { map, bump, side };
}

export function cheeseTexture() {
  const { fbm } = createNoise(31);
  const a = hex("#f0a91f");
  const b = hex("#ffd256");
  return build("cheese", sized(256), (u, v, out) => {
    mixRGB(a, b, 0.35 + fbm(u * 4, v * 4) * 0.5, out);
  });
}

export function lettuceTexture() {
  const { fbm, noise } = createNoise(41);
  const inner = hex("#4f8f2a");
  const outer = hex("#a6d35a");
  const rib = hex("#e3f3b0");
  const tmp: RGB = [0, 0, 0];
  return build("lettuce", sized(512), (u, v, out) => {
    const d = radial(u, v);
    const a = Math.atan2(v - 0.5, u - 0.5);
    mixRGB(inner, outer, clamp01(d * 0.9 + (fbm(u * 6, v * 6) - 0.5) * 0.4), tmp);
    const ribs = Math.pow(Math.abs(Math.cos(a * 7 + fbm(u * 3, v * 3) * 2.5)), 70);
    const veins = Math.pow(Math.abs(Math.sin((d * 18 + a * 3) + noise(u * 20, v * 20) * 2)), 40) * 0.35;
    mixRGB(tmp, rib, clamp01(ribs * 0.85 + veins), out);
  });
}

export function tomatoTexture() {
  const { fbm, noise } = createNoise(51);
  const skin = hex("#b3190f");
  const flesh = hex("#de3b26");
  const gel = hex("#f37c55");
  const seed = hex("#f6d690");
  const core = hex("#ec6a4a");
  const tmp: RGB = [0, 0, 0];
  return build("tomato", sized(256), (u, v, out) => {
    const d = radial(u, v);
    const a = Math.atan2(v - 0.5, u - 0.5);
    const wob = (fbm(u * 5, v * 5) - 0.5) * 0.12;
    if (d > 0.94 + wob * 0.2) mixRGB(skin, flesh, 0.15, tmp);
    else if (d > 0.74 + wob || d < 0.2 + wob) mixRGB(flesh, core, d < 0.3 ? 0.55 : 0.1, tmp);
    else {
      const lobe = Math.abs(Math.sin(a * 2 + fbm(u * 3, v * 3) * 1.4));
      const inChamber = smoothstep(0.3, 0.5, lobe);
      mixRGB(flesh, gel, inChamber * (0.45 + fbm(u * 9, v * 9) * 0.4), tmp);
      const sd = noise(u * 64, v * 64);
      if (inChamber > 0.6 && sd > 0.8 && d > 0.32 && d < 0.66) mixRGB(tmp, seed, 0.7, tmp);
    }
    scale(tmp, 0.86 + fbm(u * 8, v * 8) * 0.24, out);
  });
}

export function pickleTexture() {
  const { fbm, noise } = createNoise(61);
  const skin = hex("#4d5c19");
  const flesh = hex("#9aa846");
  const seed = hex("#d7dc9c");
  const tmp: RGB = [0, 0, 0];
  return build("pickle", sized(256), (u, v, out) => {
    const d = radial(u, v);
    mixRGB(flesh, skin, smoothstep(0.82, 0.92, d), tmp);
    if (d > 0.3 && d < 0.55 && noise(u * 40, v * 40) > 0.7) mixRGB(tmp, seed, 0.7, tmp);
    scale(tmp, 0.88 + fbm(u * 6, v * 6) * 0.25, out);
  });
}

// ---------- Surfaces ----------

export function woodTexture(kind: "dark" | "light" = "dark") {
  const { fbm } = createNoise(kind === "dark" ? 71 : 72);
  const a = hex(kind === "dark" ? "#2a170c" : "#c49a68");
  const b = hex(kind === "dark" ? "#5e3b22" : "#e4c597");
  const tmp: RGB = [0, 0, 0];
  const { noise } = createNoise(kind === "dark" ? 73 : 74);
  return build(`wood-${kind}`, sized(512), (u, v, out) => {
    const warp = fbm(u * 1.8, v * 3) * 2.2;
    const rings = Math.sin((v * 46 + warp) * Math.PI) * 0.5 + 0.5;
    const grain = fbm(u * 3, v * 160, 3);
    const pores = noise(u * 30, v * 420);
    mixRGB(a, b, clamp01(0.28 + rings * 0.32 + (grain - 0.5) * 0.7), tmp);
    scale(tmp, 0.86 + fbm(u * 6, v * 2) * 0.22 - (pores > 0.82 ? 0.12 : 0), out);
  });
}

export function stoneTexture() {
  const { fbm, noise } = createNoise(81);
  const a = hex("#101113");
  const b = hex("#22242a");
  const vein = hex("#3a3c42");
  const tmp: RGB = [0, 0, 0];
  return build("stone", sized(512), (u, v, out) => {
    mixRGB(a, b, fbm(u * 4, v * 4, 5), tmp);
    const vv = Math.abs(Math.sin((u * 2 + v * 1.2 + fbm(u * 2.5, v * 2.5) * 3.2) * Math.PI));
    mixRGB(tmp, vein, smoothstep(0.992, 1, vv) * 0.28, tmp);
    scale(tmp, 0.94 + noise(u * 260, v * 260) * 0.1, out);
  });
}

export function metalTexture() {
  const { fbm } = createNoise(91);
  const a = hex("#1c1c1e");
  const b = hex("#3a3836");
  const heat = hex("#3d3550");
  const tmp: RGB = [0, 0, 0];
  return build("metal", sized(256), (u, v, out) => {
    const d = radial(u, v);
    const ang = Math.atan2(v - 0.5, u - 0.5);
    mixRGB(a, b, fbm(ang * 2, d * 60, 3), tmp);
    mixRGB(tmp, heat, smoothstep(0.5, 0.7, d) * smoothstep(0.95, 0.75, d) * 0.4, out);
  });
}

// ---------- Breads ----------

export function parathaTextures() {
  const { fbm, noise } = createNoise(101);
  const raw = hex("#ead8ad");
  const flour = hex("#fbf6ea");
  const gold = hex("#dba64f");
  const goldEdge = hex("#c48836");
  const brown = hex("#8a5322");
  const char = hex("#4a2a12");
  const tmp: RGB = [0, 0, 0];
  const layers = (u: number, v: number) => {
    const d = radial(u, v);
    const a = Math.atan2(v - 0.5, u - 0.5);
    return Math.sin(d * 52 + a * 1.0 + fbm(u * 4, v * 4) * 5) * 0.5 + 0.5;
  };
  const rawMap = build("parathaRaw", sized(512), (u, v, out) => {
    scale(raw, 0.93 + fbm(u * 6, v * 6) * 0.12 + (layers(u, v) - 0.5) * 0.05, tmp);
    const f = noise(u * 140, v * 140);
    mixRGB(tmp, flour, f > 0.8 ? 0.8 : smoothstep(0.55, 0.9, fbm(u * 9, v * 9)) * 0.35, out);
  });
  const cookedMap = build("parathaCooked", sized(512), (u, v, out) => {
    const d = radial(u, v);
    mixRGB(gold, goldEdge, smoothstep(0.55, 1, d), tmp);
    scale(tmp, 0.92 + (layers(u, v) - 0.5) * 0.08 + (fbm(u * 14, v * 14) - 0.5) * 0.12, tmp);
    const spots = smoothstep(0.52, 0.72, fbm(u * 9, v * 9));
    mixRGB(tmp, brown, spots * 0.85, tmp);
    const c = fbm(u * 60, v * 60, 2);
    if (c > 0.72) mixRGB(tmp, char, Math.min(0.6, (c - 0.72) * 4), tmp);
    out[0] = tmp[0];
    out[1] = tmp[1];
    out[2] = tmp[2];
  });
  const bump = build(
    "parathaBump",
    sized(512),
    (u, v, out) => gray(out, layers(u, v) * 0.5 + fbm(u * 9, v * 9) * 0.5),
    { srgb: false },
  );
  return { rawMap, cookedMap, bump };
}

export function chapatiTexture() {
  const { fbm, noise } = createNoise(111);
  const base = hex("#d9b27c");
  const brown = hex("#7d4f27");
  const flour = hex("#f3e7cf");
  const tmp: RGB = [0, 0, 0];
  return build("chapati", sized(256), (u, v, out) => {
    scale(base, 0.9 + fbm(u * 6, v * 6) * 0.18, tmp);
    mixRGB(tmp, brown, smoothstep(0.6, 0.78, fbm(u * 10 + 4, v * 10)) * 0.8, tmp);
    mixRGB(tmp, flour, noise(u * 120, v * 120) > 0.82 ? 0.5 : 0, out);
  });
}

// ---------- Fillings ----------

export function crispyTextures() {
  const { fbm, noise } = createNoise(121);
  const a = hex("#a85d1d");
  const b = hex("#e3a24c");
  const crev = hex("#5d300f");
  const tmp: RGB = [0, 0, 0];
  const map = build("crispy", sized(256), (u, v, out) => {
    mixRGB(a, b, fbm(u * 8, v * 8), tmp);
    const n = noise(u * 60, v * 60);
    mixRGB(tmp, crev, n < 0.25 ? 0.6 : 0, out);
  });
  const bump = build("crispyBump", sized(256), (u, v, out) => gray(out, noise(u * 60, v * 60) * 0.7 + fbm(u * 12, v * 12) * 0.3), {
    srgb: false,
  });
  return { map, bump };
}

export function botiTexture() {
  const { fbm, noise } = createNoise(131);
  const a = hex("#a3361a");
  const b = hex("#d86a2c");
  const char = hex("#2b120a");
  const tmp: RGB = [0, 0, 0];
  return build("boti", sized(256), (u, v, out) => {
    mixRGB(a, b, fbm(u * 6, v * 6), tmp);
    mixRGB(tmp, char, smoothstep(0.62, 0.8, fbm(u * 9 + 2, v * 9)) * 0.85, tmp);
    scale(tmp, 0.9 + noise(u * 70, v * 70) * 0.2, out);
  });
}

export function seekhTexture() {
  const { fbm, noise } = createNoise(141);
  const a = hex("#5e2f15");
  const b = hex("#8d4a23");
  const herb = hex("#3f5d1c");
  const tmp: RGB = [0, 0, 0];
  return build("seekh", sized(256), (u, v, out) => {
    mixRGB(a, b, fbm(u * 5, v * 14), tmp);
    if (noise(u * 70, v * 70) > 0.84) mixRGB(tmp, herb, 0.8, tmp);
    const ridge = Math.abs(Math.sin(v * 40 + fbm(u * 3, v * 3) * 3));
    scale(tmp, 0.82 + ridge * 0.25, out);
  });
}

// ---------- Pizza ----------

export function pizzaTextures() {
  const { fbm, noise } = createNoise(151);
  const cheese = hex("#f4d47c");
  const melt = hex("#fbe7a8");
  const blister = hex("#c27f2f");
  const sauce = hex("#b02a17");
  const crust = hex("#d99a4c");
  const crustDark = hex("#9a5a22");
  const tmp: RGB = [0, 0, 0];
  const map = build("pizza", sized(512), (u, v, out) => {
    const d = radial(u, v);
    if (d < 0.835) {
      mixRGB(cheese, melt, fbm(u * 7, v * 7), tmp);
      mixRGB(tmp, blister, smoothstep(0.6, 0.78, fbm(u * 11 + 5, v * 11)) * 0.9, tmp);
      mixRGB(tmp, sauce, smoothstep(0.78, 0.835, d) * smoothstep(0.45, 0.6, fbm(u * 14, v * 14)), tmp);
    } else if (d < 0.87) {
      mixRGB(sauce, crust, smoothstep(0.84, 0.87, d), tmp);
    } else {
      mixRGB(crust, crustDark, smoothstep(0.9, 1.0, d) * 0.6 + smoothstep(0.62, 0.8, fbm(u * 12, v * 12)) * 0.5, tmp);
    }
    scale(tmp, 0.94 + noise(u * 90, v * 90) * 0.12, out);
  });
  const bump = build("pizzaBump", sized(512), (u, v, out) => gray(out, fbm(u * 9, v * 9) * 0.6 + noise(u * 60, v * 60) * 0.4), {
    srgb: false,
  });
  return { map, bump };
}

// ---------- Effects ----------

export function softSpriteTexture() {
  return build("sprite", 128, (u, v, out) => {
    const d = radial(u, v);
    out[0] = out[1] = out[2] = 255;
    return Math.round(Math.pow(clamp01(1 - d), 2.2) * 255);
  });
}

export function flourTexture() {
  const { fbm, noise } = createNoise(161);
  return build("flour", sized(512), (u, v, out) => {
    const d = radial(u, v);
    out[0] = out[1] = 248;
    out[2] = 238;
    const cloud = smoothstep(0.42, 0.78, fbm(u * 4, v * 4, 5)) * 0.5;
    const speck = noise(u * 230, v * 230) > 0.86 ? 0.45 : 0;
    return Math.round(clamp01(cloud + speck * smoothstep(0.35, 0.7, fbm(u * 3 + 9, v * 3))) * smoothstep(1, 0.35, d) * 255);
  });
}

/** Soft radial falloff used as a cheap, stable contact shadow under food. */
export function shadowTexture() {
  const key = "shadow";
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(0,0,0,0.9)");
  g.addColorStop(0.35, "rgba(0,0,0,0.6)");
  g.addColorStop(0.7, "rgba(0,0,0,0.18)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  cache.set(key, tex);
  return tex;
}

/** Studio-style backdrop rendered as the scene background (keeps post-processing alpha-safe). */
export function backdropTexture(kind: "studio" | "kitchen") {
  const key = `backdrop-${kind}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  if (kind === "studio") {
    g.addColorStop(0, "#07080b");
    g.addColorStop(0.45, "#15161b");
    g.addColorStop(0.75, "#1d1416");
    g.addColorStop(1, "#0b0c0f");
  } else {
    g.addColorStop(0, "#080706");
    g.addColorStop(0.5, "#17110c");
    g.addColorStop(0.85, "#2a1609");
    g.addColorStop(1, "#120a06");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}
