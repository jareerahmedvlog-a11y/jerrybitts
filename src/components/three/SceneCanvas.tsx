"use client";

import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useExperience } from "@/state/experience";
import { setTextureQuality } from "./textures";

export function useInView<T extends Element>(rootMargin = "0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, inView] as const;
}

class SceneErrorBoundary extends Component<{ fallback: ReactNode; onError?: (e: Error) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.warn("[3d] scene failed, showing photo fallback:", error.message);
    this.props.onError?.(error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export { SceneErrorBoundary };

/**
 * A WebGL canvas that mounts only when near the viewport, stops rendering when
 * off-screen, adapts resolution to device performance and never blocks the page:
 * any failure swaps in the provided photo fallback.
 */
export function SceneCanvas({
  children,
  fallback,
  className = "",
  camera = { position: [0, 2.5, 7] as [number, number, number], fov: 32 },
  mountMargin = "120% 0px",
}: {
  children: ReactNode;
  fallback: ReactNode;
  className?: string;
  camera?: { position: [number, number, number]; fov: number };
  mountMargin?: string;
}) {
  const { capability, report3dFailure } = useExperience();
  const [holderRef, near] = useInView<HTMLDivElement>(mountMargin);
  const [visRef, visible] = useInView<HTMLDivElement>("10% 0px");
  const [dpr, setDpr] = useState<number>(1.5);
  const [lost, setLost] = useState(false);
  const low = capability.lowPower;
  setTextureQuality(low);

  if (!capability.webgl && capability.checked) return <div className={className}>{fallback}</div>;

  return (
    <div ref={holderRef} className={className}>
      <div ref={visRef} className="absolute inset-0">
        {lost ? (
          fallback
        ) : near ? (
          <SceneErrorBoundary
            fallback={fallback}
            onError={(e) => {
              if (/webgl|context/i.test(e.message)) report3dFailure();
            }}
          >
            <Canvas
              dpr={low ? 1 : Math.min(dpr, 2)}
              frameloop={visible ? "always" : "never"}
              camera={{ position: camera.position, fov: camera.fov, near: 0.1, far: 100 }}
              gl={{ antialias: !low, powerPreference: "high-performance", alpha: false, stencil: false }}
              onCreated={({ gl }) => {
                gl.toneMapping = THREE.ACESFilmicToneMapping;
                gl.toneMappingExposure = 1.05;
                gl.domElement.addEventListener("webglcontextlost", (ev) => {
                  ev.preventDefault();
                  setLost(true);
                });
              }}
              style={{ touchAction: "pan-y" }}
            >
              {!low && (
                <PerformanceMonitor
                  bounds={() => [40, 58]}
                  onDecline={() => setDpr((d) => Math.max(1, d - 0.25))}
                  onIncline={() => setDpr((d) => Math.min(1.75, d + 0.25))}
                />
              )}
              <Suspense fallback={null}>{children}</Suspense>
            </Canvas>
          </SceneErrorBoundary>
        ) : null}
      </div>
    </div>
  );
}
