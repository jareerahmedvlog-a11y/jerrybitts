"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type ExperienceMode = "3d" | "normal";

export type Capability = {
  checked: boolean;
  webgl: boolean;
  lowPower: boolean;
  reducedMotion: boolean;
};

type ExperienceContextValue = {
  mode: ExperienceMode;
  /** True until the visitor has picked an experience in this browser session. */
  needsChoice: boolean;
  capability: Capability;
  can3d: boolean;
  canNormal: boolean;
  notice: string | null;
  setMode: (mode: ExperienceMode, opts?: { scroll?: boolean }) => void;
  report3dFailure: (reason?: string) => void;
  dismissNotice: () => void;
};

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

function detectCapability(): Capability {
  let webgl = false;
  try {
    const canvas = document.createElement("canvas");
    webgl = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    webgl = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const lowPower = memory <= 2 || cores <= 2 || (coarse && memory <= 4 && cores <= 4);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return { checked: true, webgl, lowPower, reducedMotion };
}

function persistMode(mode: ExperienceMode) {
  // Session cookie (no expiry): remembered for this browsing session only, and
  // readable by the server so the right experience renders without flicker.
  document.cookie = `jb_mode=${mode}; path=/; SameSite=Lax`;
  document.documentElement.dataset.mode = mode;
}

export function ExperienceProvider({
  initialMode,
  hasChosen,
  mode3dEnabled,
  modeNormalEnabled,
  children,
}: {
  initialMode: ExperienceMode;
  hasChosen: boolean;
  mode3dEnabled: boolean;
  modeNormalEnabled: boolean;
  children: React.ReactNode;
}) {
  const [mode, setModeState] = useState<ExperienceMode>(initialMode);
  const [needsChoice, setNeedsChoice] = useState(!hasChosen);
  const [capability, setCapability] = useState<Capability>({
    checked: false,
    webgl: true,
    lowPower: false,
    reducedMotion: false,
  });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const cap = detectCapability();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capabilities are only knowable after mount
    setCapability(cap);
    if (initialMode === "3d" && (!cap.webgl || !mode3dEnabled)) {
      setModeState("normal");
      persistMode("normal");
      if (!cap.webgl) setNotice("3D needs WebGL, which this browser doesn't support. Showing the Normal experience.");
    }
    if (initialMode === "normal" && !modeNormalEnabled && mode3dEnabled && cap.webgl) {
      setModeState("3d");
      persistMode("3d");
    }
  }, [initialMode, mode3dEnabled, modeNormalEnabled]);

  const can3d = mode3dEnabled && capability.webgl;
  // Normal mode is the guaranteed fallback: ordering must work even if 3D cannot run.
  const canNormal = modeNormalEnabled || !can3d;

  const setMode = useCallback(
    (next: ExperienceMode, opts?: { scroll?: boolean }) => {
      const target = next === "3d" && !can3d ? "normal" : next;
      setModeState(target);
      persistMode(target);
      setNeedsChoice(false);
      if (opts?.scroll) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    },
    [can3d],
  );

  const report3dFailure = useCallback((reason?: string) => {
    setModeState("normal");
    persistMode("normal");
    setNotice(reason ?? "3D couldn't start on this device, so we switched you to the Normal experience. Your selection is safe.");
  }, []);

  const value = useMemo(
    () => ({
      mode,
      needsChoice,
      capability,
      can3d,
      canNormal,
      notice,
      setMode,
      report3dFailure,
      dismissNotice: () => setNotice(null),
    }),
    [mode, needsChoice, capability, can3d, canNormal, notice, setMode, report3dFailure],
  );

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}

export function useExperience() {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error("useExperience must be used inside ExperienceProvider");
  return ctx;
}
