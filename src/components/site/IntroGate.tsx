"use client";
/* eslint-disable @next/next/no-img-element -- local, pre-optimised brand imagery */

import { useEffect, useState } from "react";
import { ArrowRightIcon, CubeIcon, ImageIcon } from "@/components/ui/icons";
import { useExperience } from "@/state/experience";
import { useSiteData } from "@/state/site-data";

const DEFAULT_LOGO = "/brand/jerry-bites-logo.png";

export function IntroGate() {
  const { needsChoice, setMode, can3d, canNormal, capability } = useExperience();
  const { settings } = useSiteData();
  const [phase, setPhase] = useState<"logo" | "choose" | "leaving" | "done">("logo");

  useEffect(() => {
    if (!needsChoice) return;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => setPhase((p) => (p === "logo" ? "choose" : p)), 2600);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "";
    };
  }, [needsChoice]);

  // Only one experience available: no need to ask.
  useEffect(() => {
    if (!needsChoice || phase !== "choose" || !capability.checked) return;
    if (!can3d) enter("normal");
    else if (!canNormal) enter("3d");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, can3d, canNormal, capability.checked, needsChoice]);

  function enter(mode: "3d" | "normal") {
    setPhase("leaving");
    setTimeout(() => {
      setMode(mode);
      setPhase("done");
      document.body.style.overflow = "";
      window.scrollTo({ top: 0 });
    }, 650);
  }

  if (!needsChoice || phase === "done") return null;

  const logoSrc = settings.logoUrl === DEFAULT_LOGO ? "/brand/jerry-bites-logo-plate.png" : settings.logoUrl;
  const tagline = settings.tagline;
  const choosing = phase === "choose" || phase === "leaving";

  return (
    <div
      className={`fixed inset-0 z-[100] overflow-y-auto bg-ink text-cream transition-opacity duration-700 ${phase === "leaving" ? "opacity-0" : "opacity-100"}`}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Jerry Bites Express"
    >
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_45%,rgba(215,38,46,0.22),transparent_70%)]" />
        <div className="absolute -left-40 bottom-0 size-[38rem] rounded-full bg-brand-blue/15 blur-[120px]" />
        <div className="absolute -right-40 top-0 size-[34rem] rounded-full bg-brand-red/15 blur-[120px]" />
      </div>

      <div className="relative flex min-h-full flex-col items-center justify-center px-5 py-16">
        <div
          className={`flex flex-col items-center transition-all duration-[1100ms] ease-[var(--ease-out-expo)] ${
            choosing ? "-translate-y-2 scale-[0.78]" : ""
          }`}
        >
          <div className="intro-logo relative flex items-center justify-center overflow-hidden rounded-[22px] bg-white px-6 py-5 shadow-[0_40px_120px_-30px_rgba(215,38,46,0.55)]">
            <img
              src={logoSrc}
              alt="Jerry Bites"
              className="block h-[72px] w-auto max-w-[min(280px,78vw)] object-contain sm:h-[104px]"
              draggable={false}
            />
            <span className="intro-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
          </div>
          <p className="mt-7 flex flex-wrap justify-center gap-x-[0.5em] text-center text-[0.72rem] font-extrabold uppercase tracking-[0.42em] text-cream/85 sm:text-sm">
            {tagline.split(" ").map((word, i) => (
              <span key={i} className="intro-word inline-block" style={{ animationDelay: `${900 + i * 110}ms` }}>
                {word}
              </span>
            ))}
          </p>
        </div>

        {!choosing && (
          <button
            type="button"
            onClick={() => setPhase("choose")}
            className="absolute bottom-8 text-xs font-bold uppercase tracking-[0.3em] text-cream/50 transition hover:text-cream"
          >
            Skip intro
          </button>
        )}

        {choosing && (
          <div className="mt-10 w-full max-w-5xl">
            <p className="display animate-fade-up text-center text-4xl sm:text-6xl">How do you want to see our food?</p>
            <p className="mx-auto mt-3 max-w-xl animate-fade-up text-center text-sm text-cream/60 [animation-delay:100ms]">
              You can switch any time from the top of the page. Your selection stays with you.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                disabled={!can3d}
                onClick={() => enter("3d")}
                className="group relative min-h-[300px] animate-fade-up overflow-hidden rounded-[32px] text-left ring-1 ring-white/15 transition duration-500 [animation-delay:150ms] hover:ring-brand-blue disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[380px]"
              >
                <img src="/images/food/burger-layers.webp" alt="" className="absolute inset-0 size-full object-cover transition duration-[1400ms] group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
                <div className="relative flex h-full flex-col justify-end gap-3 p-7">
                  <span className="chip w-fit bg-brand-blue text-white">
                    <CubeIcon size={14} /> Cinematic
                  </span>
                  <span className="display text-4xl sm:text-5xl">Enter 3D experience</span>
                  <span className="max-w-sm text-sm text-cream/75">
                    Scroll to watch your burger build itself and your giant roll cook on the tawa.
                  </span>
                  <span className="text-xs font-semibold text-cream/50">
                    {!can3d
                      ? "3D isn't supported on this device."
                      : capability.lowPower
                        ? "This device may run 3D slowly - Normal is faster."
                        : "Best on Wi-Fi and newer phones."}
                  </span>
                  <span className="mt-2 inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.14em] text-brand-blue">
                    Enter <ArrowRightIcon size={18} className="transition group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
              <button
                type="button"
                disabled={!canNormal}
                onClick={() => enter("normal")}
                className="group relative min-h-[300px] animate-fade-up overflow-hidden rounded-[32px] text-left ring-1 ring-white/15 transition duration-500 [animation-delay:250ms] hover:ring-brand-red disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[380px]"
              >
                <img src="/images/food/food-spread.webp" alt="" className="absolute inset-0 size-full object-cover transition duration-[1400ms] group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-transparent" />
                <div className="relative flex h-full flex-col justify-end gap-3 p-7">
                  <span className="chip w-fit bg-brand-red text-white">
                    <ImageIcon size={14} /> Fast & classic
                  </span>
                  <span className="display text-4xl sm:text-5xl">Enter normal experience</span>
                  <span className="max-w-sm text-sm text-cream/75">
                    Our full menu with photos, prices and deals. Quickest way to order.
                  </span>
                  <span className="text-xs font-semibold text-cream/50">
                    {capability.lowPower ? "Recommended for this device." : "Light on data and battery."}
                  </span>
                  <span className="mt-2 inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.14em] text-brand-red">
                    Enter <ArrowRightIcon size={18} className="transition group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .intro-logo { animation: intro-logo 1.4s cubic-bezier(0.16,1,0.3,1) both; }
        .intro-sweep { animation: intro-sweep 1.6s 0.7s ease-in-out both; }
        .intro-word { animation: intro-word 0.8s cubic-bezier(0.16,1,0.3,1) both; }
        @keyframes intro-logo {
          0% { opacity: 0; transform: perspective(900px) translateZ(-160px) rotateX(14deg); filter: blur(14px); }
          60% { filter: blur(0); }
          100% { opacity: 1; transform: none; filter: none; }
        }
        @keyframes intro-sweep { from { transform: translateX(0) skewX(-18deg); } to { transform: translateX(520%) skewX(-18deg); } }
        @keyframes intro-word { from { opacity: 0; transform: translateY(10px); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }
        @media (prefers-reduced-motion: reduce) { .intro-logo, .intro-sweep, .intro-word { animation: none; } }
      `}</style>
    </div>
  );
}
