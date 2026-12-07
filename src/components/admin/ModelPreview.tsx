"use client";

import { Bounds, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { GltfModel } from "@/components/three/food/GltfModel";
import { SceneErrorBoundary } from "@/components/three/SceneCanvas";
import { StudioLights } from "@/components/three/Studio";

/** Lets the owner check an uploaded model before customers see it. */
export default function ModelPreview({ url }: { url: string }) {
  return (
    <div className="relative h-64 overflow-hidden rounded-2xl bg-ink">
      <SceneErrorBoundary
        fallback={<p className="grid h-full place-items-center p-6 text-center text-sm font-semibold text-brand-red">This model could not be displayed. Customers will see the product photo instead.</p>}
      >
        <Canvas camera={{ position: [0, 2.2, 5], fov: 35 }} dpr={[1, 1.5]}>
          <color attach="background" args={["#15171c"]} />
          <StudioLights />
          <Suspense fallback={null}>
            <Bounds fit clip observe margin={1.2}>
              <GltfModel url={url} />
            </Bounds>
          </Suspense>
          <OrbitControls makeDefault autoRotate autoRotateSpeed={1.2} />
        </Canvas>
      </SceneErrorBoundary>
      <span className="pointer-events-none absolute bottom-3 left-3 chip bg-white/10 text-white">Drag to rotate</span>
    </div>
  );
}
