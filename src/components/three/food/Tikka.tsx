"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { bowlGeometry, deformDisc, discGrid, displace, plateGeometry } from "../geometry";
import { mulberry32 } from "../noise";
import { botiTexture, chapatiTexture } from "../textures";

/** Charcoal chicken tikka served with two folded chapati, lemon, onions and chutney. */
export function TikkaPlate({ lowQuality = false, chapati = 2 }: { lowQuality?: boolean; chapati?: number }) {
  const a = useMemo(() => {
    const rand = mulberry32(5);
    const tikkaGeo = displace(new THREE.SphereGeometry(1, 40, 28), 0.09, 2.6, 23);
    const chapatis = Array.from({ length: Math.max(0, Math.min(3, chapati)) }, () => {
      const d = discGrid(0.78, lowQuality ? 32 : 48);
      deformDisc(d, { fold: 1, puff: 0.15 });
      return d;
    });
    return {
      plateGeo: plateGeometry(1.75),
      plateMat: new THREE.MeshPhysicalMaterial({ color: "#f3eee5", roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.1 }),
      tikkaGeo,
      tikkaMat: new THREE.MeshPhysicalMaterial({ map: botiTexture(), roughness: 0.48, clearcoat: 0.45, clearcoatRoughness: 0.3 }),
      chapatis,
      chapatiMat: new THREE.MeshStandardMaterial({ map: chapatiTexture(), roughness: 0.85, side: THREE.DoubleSide }),
      lemonMat: new THREE.MeshPhysicalMaterial({ color: "#f2d23a", roughness: 0.3, clearcoat: 0.6 }),
      onionMat: new THREE.MeshPhysicalMaterial({ color: "#e8d6f0", roughness: 0.3, clearcoat: 0.6 }),
      bowlGeo: bowlGeometry(0.34, 0.2),
      chutneyMat: new THREE.MeshPhysicalMaterial({ color: "#4f8a22", roughness: 0.25, clearcoat: 0.8 }),
      onions: Array.from({ length: 5 }, () => ({ x: (rand() - 0.5) * 0.4, z: (rand() - 0.5) * 0.3, r: 0.1 + rand() * 0.06, rx: Math.PI / 2 + (rand() - 0.5) * 0.4 })),
    };
  }, [lowQuality, chapati]);

  return (
    <group>
      <mesh geometry={a.plateGeo} material={a.plateMat} />
      <group position={[-0.35, 0.33, -0.15]} rotation={[0.1, 0.6, -0.08]}>
        <mesh geometry={a.tikkaGeo} material={a.tikkaMat} scale={[0.62, 0.3, 0.42]} />
        <mesh material={a.plateMat} position={[0.62, -0.02, 0.05]} rotation-z={Math.PI / 2 - 0.15}>
          <cylinderGeometry args={[0.045, 0.06, 0.32, 12]} />
        </mesh>
      </group>
      {a.chapatis.map((d, i) => (
        <mesh
          key={i}
          geometry={d.geo}
          material={a.chapatiMat}
          position={[0.62 - i * 0.12, 0.08 + i * 0.07, 0.35 + i * 0.12]}
          rotation={[0, -0.9 + i * 0.25, 0]}
        />
      ))}
      <mesh material={a.lemonMat} position={[0.2, 0.12, -0.95]} rotation={[0, 0.4, Math.PI / 2]}>
        <sphereGeometry args={[0.2, 20, 12, 0, Math.PI]} />
      </mesh>
      <group position={[-0.95, 0.06, 0.65]}>
        {a.onions.map((o, i) => (
          <mesh key={i} material={a.onionMat} position={[o.x, 0.02 + i * 0.015, o.z]} rotation={[o.rx, 0, i]}>
            <torusGeometry args={[o.r, 0.016, 8, 26]} />
          </mesh>
        ))}
      </group>
      <group position={[1.15, 0.0, -0.7]}>
        <mesh geometry={a.bowlGeo} material={a.plateMat} />
        <mesh material={a.chutneyMat} position-y={0.15} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.29, 28]} />
        </mesh>
      </group>
    </group>
  );
}
