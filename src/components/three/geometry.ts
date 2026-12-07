import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createNoise } from "./noise";

/** Projects UVs straight down (top view), so radial food textures land correctly on domes and lathes. */
export function planarUV(geo: THREE.BufferGeometry, radius: number) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / (2 * radius) + 0.5;
    uv[i * 2 + 1] = pos.getZ(i) / (2 * radius) + 0.5;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** Organic surface variation so nothing looks machine-perfect. */
export function displace(geo: THREE.BufferGeometry, amount: number, freq: number, seed = 1) {
  const { fbm } = createNoise(seed);
  const pos = geo.attributes.position;
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = (fbm(x * freq + 10, z * freq + y * freq * 0.7 + 10, 3) - 0.5) * 2 * amount;
    pos.setXYZ(i, x + nrm.getX(i) * n, y + nrm.getY(i) * n, z + nrm.getZ(i) * n);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function bunTopGeometry(R: number, H: number) {
  const pts: THREE.Vector2[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * (Math.PI / 2);
    pts.push(new THREE.Vector2(R * Math.pow(Math.sin(th), 0.72), H * Math.pow(Math.cos(th), 1.25)));
  }
  pts.push(new THREE.Vector2(R * 0.995, -0.025), new THREE.Vector2(R * 0.965, -0.05), new THREE.Vector2(0.0001, -0.05));
  const geo = new THREE.LatheGeometry(pts, 96);
  planarUV(geo, R * 1.02);
  return displace(geo, 0.012, 2.2, 3);
}

export function bunBottomGeometry(R: number, H: number) {
  const pts = [
    new THREE.Vector2(0.0001, 0),
    new THREE.Vector2(R * 0.9, 0),
    new THREE.Vector2(R * 0.97, 0.03),
    new THREE.Vector2(R, 0.1),
    new THREE.Vector2(R * 1.0, H * 0.65),
    new THREE.Vector2(R * 0.985, H - 0.02),
    new THREE.Vector2(R * 0.96, H),
    new THREE.Vector2(0.0001, H),
  ];
  // Keeps the lathe's own UVs (v runs along the profile) for the side texture.
  const geo = new THREE.LatheGeometry(pts, 96);
  return displace(geo, 0.01, 2.5, 4);
}

export function pattyGeometry(R: number, H: number) {
  const geo = new THREE.CylinderGeometry(R, R * 0.98, H, 80, 4, false);
  const { fbm } = createNoise(5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const k = 1 + (fbm(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + y * 3, 3) - 0.5) * 0.09;
    const bump = (fbm(x * 3 + 2, z * 3 + 2, 3) - 0.5) * 0.04 * Math.sign(y);
    pos.setXYZ(i, x * k, y + (r > 0.01 ? bump : 0), z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

export function lettuceGeometry(R: number) {
  const geo = new THREE.RingGeometry(0.12, R, 160, 12);
  geo.rotateX(-Math.PI / 2);
  const { fbm } = createNoise(7);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    let r = Math.hypot(x, z);
    const t = r / R;
    r *= 1 + 0.07 * Math.sin(a * 5 + 1) + (fbm(Math.cos(a) * 3, Math.sin(a) * 3, 3) - 0.5) * 0.16;
    const y =
      0.09 * Math.sin(a * 7 + t * 3) * t * t +
      (fbm(x * 2 + 4, z * 2, 3) - 0.5) * 0.08 +
      0.045 * Math.sin(a * 42) * Math.max(0, t - 0.75) * 4 -
      Math.max(0, t - 0.85) * 0.35;
    pos.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
  }
  planarUV(geo, R * 1.1);
  geo.computeVertexNormals();
  return geo;
}

/** Square grid mapped onto a disc so it can bend smoothly (paratha, chapati). */
export function discGrid(radius: number, segments: number) {
  const geo = new THREE.PlaneGeometry(2, 2, segments, segments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x * Math.sqrt(1 - (y * y) / 2);
    const v = y * Math.sqrt(1 - (x * x) / 2);
    pos.setXYZ(i, u * radius, 0, -v * radius);
    uv.setXY(i, u * 0.5 + 0.5, v * 0.5 + 0.5);
  }
  geo.computeVertexNormals();
  const base = new Float32Array(pos.array as Float32Array);
  const { fbm } = createNoise(9);
  const rough = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) rough[i] = fbm(base[i * 3] * 2 + 3, base[i * 3 + 2] * 2 + 3, 3);
  return { geo, base, rough, radius };
}

export type DiscDeform = {
  /** 0 = flat, 1 = rolled into a tube around the z axis. */
  wrap?: number;
  /** 0..1 dome when the bread puffs up on the tawa. */
  puff?: number;
  /** 0..1 fold of the +x half over the -x half (chapati half-moon). */
  fold?: number;
  /** +1 curls upward in local space; -1 when the mesh is flipped upside down. */
  dir?: number;
  wrapRadius?: number;
};

export function deformDisc(d: ReturnType<typeof discGrid>, o: DiscDeform) {
  const { geo, base, rough, radius } = d;
  const arr = geo.attributes.position.array as Float32Array;
  const wrap = o.wrap ?? 0;
  const puff = o.puff ?? 0;
  const fold = o.fold ?? 0;
  const dir = o.dir ?? 1;
  const R = o.wrapRadius ?? 0.48;
  const count = base.length / 3;
  for (let i = 0; i < count; i++) {
    const bx = base[i * 3];
    const bz = base[i * 3 + 2];
    const r2 = (bx * bx + bz * bz) / (radius * radius);
    let x = bx;
    let y = puff * 0.1 * Math.max(0, 1 - r2) * (0.55 + rough[i] * 0.9) + (rough[i] - 0.5) * 0.012;
    if (wrap > 0.0005) {
      // Each slice along the roll wraps fully around its own radius, sized to the
      // bread available at that point, so a round paratha becomes a tapered roll.
      const s = Math.abs(bx);
      const sign = bx >= 0 ? 1 : -1;
      const halfWidth = Math.sqrt(Math.max(0.0001, radius * radius - bz * bz));
      const rz = Math.max(0.06, Math.min(R, halfWidth / (Math.PI * 1.12)));
      const Rf = rz / wrap;
      const theta = s / Rf;
      const layer = sign > 0 ? 0.035 * Math.min(1, theta / Math.PI) : 0;
      const rr = Rf + layer;
      x = sign * rr * Math.sin(theta);
      y += rr * (1 - Math.cos(theta));
    }
    if (fold > 0.0005 && bx > 0) {
      const r0 = 0.05;
      const thetaF = Math.PI * 0.94 * fold;
      const arc = thetaF * r0;
      if (bx <= arc) {
        const th = bx / r0;
        x = r0 * Math.sin(th);
        y += r0 * (1 - Math.cos(th));
      } else {
        const ex = r0 * Math.sin(thetaF);
        const ey = r0 * (1 - Math.cos(thetaF));
        x = ex + Math.cos(thetaF) * (bx - arc);
        y += ey + Math.sin(thetaF) * (bx - arc);
      }
    }
    arr[i * 3] = x;
    arr[i * 3 + 1] = y * dir;
    arr[i * 3 + 2] = bz;
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
}

export function lumpGeometry(w: number, h: number, d: number, seed: number, amount = 0.025) {
  const geo = new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.3);
  return displace(geo, amount, 9, seed);
}

export function pizzaBaseGeometry(R: number) {
  const pts = [
    new THREE.Vector2(0.0001, 0),
    new THREE.Vector2(R * 0.9, 0),
    new THREE.Vector2(R * 0.985, 0.025),
    new THREE.Vector2(R * 1.0, 0.085),
    new THREE.Vector2(R * 0.975, 0.15),
    new THREE.Vector2(R * 0.93, 0.165),
    new THREE.Vector2(R * 0.885, 0.13),
    new THREE.Vector2(R * 0.86, 0.085),
    new THREE.Vector2(R * 0.5, 0.075),
    new THREE.Vector2(0.0001, 0.078),
  ];
  const geo = new THREE.LatheGeometry(pts, 120);
  planarUV(geo, R);
  return displace(geo, 0.008, 3, 15);
}

export function plateGeometry(R: number) {
  const pts = [
    new THREE.Vector2(0.0001, 0.0),
    new THREE.Vector2(R * 0.55, 0.0),
    new THREE.Vector2(R * 0.6, 0.02),
    new THREE.Vector2(R * 0.62, 0.04),
    new THREE.Vector2(R * 0.97, 0.12),
    new THREE.Vector2(R, 0.14),
    new THREE.Vector2(R * 0.985, 0.155),
    new THREE.Vector2(R * 0.6, 0.065),
    new THREE.Vector2(0.0001, 0.05),
  ];
  return new THREE.LatheGeometry(pts, 96);
}

export function bowlGeometry(R: number, H: number) {
  const pts = [
    new THREE.Vector2(0.0001, 0),
    new THREE.Vector2(R * 0.55, 0),
    new THREE.Vector2(R * 0.9, H * 0.45),
    new THREE.Vector2(R, H),
    new THREE.Vector2(R * 0.93, H),
    new THREE.Vector2(R * 0.83, H * 0.5),
    new THREE.Vector2(R * 0.5, H * 0.12),
    new THREE.Vector2(0.0001, H * 0.1),
  ];
  return new THREE.LatheGeometry(pts, 64);
}

export function tawaGeometry(R: number) {
  const pts = [
    new THREE.Vector2(0.0001, 0.0),
    new THREE.Vector2(R * 0.7, 0.03),
    new THREE.Vector2(R * 0.97, 0.12),
    new THREE.Vector2(R, 0.15),
    new THREE.Vector2(R * 0.99, 0.17),
    new THREE.Vector2(R * 0.96, 0.15),
    new THREE.Vector2(R * 0.7, 0.06),
    new THREE.Vector2(0.0001, 0.035),
  ];
  const geo = new THREE.LatheGeometry(pts, 96);
  planarUV(geo, R);
  return geo;
}
