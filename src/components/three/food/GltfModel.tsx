"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/** Admin-uploaded GLB/GLTF, auto-centred and scaled to fit the stage. */
export function GltfModel({ url, targetSize = 2.8, animate = true }: { url: string; targetSize?: number; animate?: boolean }) {
  const gltf = useGLTF(url, "/draco/");
  const group = useRef<THREE.Group>(null);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = targetSize / Math.max(size.x, size.y, size.z, 0.0001);
    return { s, offset: new THREE.Vector3(-center.x * s, -box.min.y * s, -center.z * s) };
  }, [scene, targetSize]);
  const { actions, names } = useAnimations(gltf.animations, group);

  useEffect(() => {
    if (!animate || names.length === 0) return;
    const action = actions[names[0]];
    action?.reset().fadeIn(0.4).play();
    return () => {
      action?.fadeOut(0.2);
    };
  }, [actions, names, animate]);

  return (
    <group ref={group} position={fit.offset} scale={fit.s}>
      <primitive object={scene} />
    </group>
  );
}
