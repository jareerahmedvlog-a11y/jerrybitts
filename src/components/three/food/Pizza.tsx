"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { lumpGeometry, pizzaBaseGeometry } from "../geometry";
import { mulberry32 } from "../noise";
import { botiTexture, pizzaTextures, woodTexture } from "../textures";

type Topping = { geo: THREE.BufferGeometry; mat: THREE.Material; count: number; y: number; scale: [number, number, number] };

function scatter(count: number, radius: number, rand: () => number, minDist: number, taken: { x: number; z: number }[]) {
  const out: { x: number; z: number; r: number }[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * radius;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < minDist)) continue;
    taken.push({ x, z });
    out.push({ x, z, r: rand() * Math.PI * 2 });
  }
  return out;
}

/** Loaded chicken pizza on a wooden board. `size` scales small / regular / large. */
export function Pizza({ size = 1, lowQuality = false, withBoard = true }: { size?: number; lowQuality?: boolean; withBoard?: boolean }) {
  const a = useMemo(() => {
    const R = 1.25;
    const { map, bump } = pizzaTextures();
    const baseMat = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 1.6, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const rand = mulberry32(17);
    const taken: { x: number; z: number }[] = [];
    const toppings: Topping[] = [
      {
        geo: lumpGeometry(0.13, 0.08, 0.11, 21, 0.015),
        mat: new THREE.MeshPhysicalMaterial({ map: botiTexture(), roughness: 0.5, clearcoat: 0.4 }),
        count: lowQuality ? 18 : 30,
        y: 0.11,
        scale: [1, 1, 1],
      },
      {
        geo: new THREE.TorusGeometry(0.09, 0.016, 6, 16, Math.PI * 0.9),
        mat: new THREE.MeshPhysicalMaterial({ color: "#3f8a2a", roughness: 0.3, clearcoat: 0.6 }),
        count: lowQuality ? 10 : 16,
        y: 0.095,
        scale: [1, 1, 1.6],
      },
      {
        geo: new THREE.TorusGeometry(0.12, 0.012, 6, 18, Math.PI * 0.75),
        mat: new THREE.MeshPhysicalMaterial({ color: "#a2477f", roughness: 0.3, clearcoat: 0.6 }),
        count: lowQuality ? 10 : 16,
        y: 0.095,
        scale: [1, 1, 1.4],
      },
      {
        geo: new THREE.BoxGeometry(0.07, 0.025, 0.05),
        mat: new THREE.MeshPhysicalMaterial({ color: "#c82a1c", roughness: 0.3, clearcoat: 0.6 }),
        count: lowQuality ? 6 : 12,
        y: 0.09,
        scale: [1, 1, 1],
      },
    ];
    const meshes = toppings.map((t, ti) => {
      const mesh = new THREE.InstancedMesh(t.geo, t.mat, t.count);
      const spots = scatter(t.count, R * 0.78, rand, ti === 0 ? 0.17 : 0.1, taken);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      spots.forEach((s, i) => {
        q.setFromEuler(new THREE.Euler(ti === 0 ? rand() * 0.4 : Math.PI / 2, s.r, ti === 0 ? rand() * 0.4 : 0));
        m.compose(new THREE.Vector3(s.x, t.y, s.z), q, new THREE.Vector3(...t.scale));
        mesh.setMatrixAt(i, m);
      });
      mesh.count = spots.length;
      mesh.instanceMatrix.needsUpdate = true;
      return mesh;
    });
    const wood = woodTexture("dark");
    return {
      baseGeo: pizzaBaseGeometry(R),
      baseMat,
      meshes,
      boardMat: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.6 }),
    };
  }, [lowQuality]);

  return (
    <group scale={size}>
      {withBoard && (
        <mesh material={a.boardMat} position-y={-0.05}>
          <cylinderGeometry args={[1.42, 1.44, 0.1, 72]} />
        </mesh>
      )}
      <mesh geometry={a.baseGeo} material={a.baseMat} />
      {a.meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
}
