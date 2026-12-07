"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Component, useRef, useState, type ReactNode } from "react";
import { ArrowDownIcon } from "@/components/ui/icons";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export type StoryStage = { at: number; kicker?: string; title: string; body?: string };

/**
 * Maps the scroll position through a tall section to 0..1 progress. Progress follows
 * the scrollbar exactly, so scrolling back up plays the animation in reverse.
 */
export function useScrollProgress(stages: StoryStage[]) {
  const sectionRef = useRef<HTMLElement>(null);
  const target = useRef(0);
  const smooth = useRef(0);
  const [stage, setStage] = useState(0);

  useGSAP(
    () => {
      const update = (p: number) => {
        target.current = p;
        let s = 0;
        for (let i = 0; i < stages.length; i++) if (p >= stages[i].at) s = i;
        setStage((prev) => (prev === s ? prev : s));
      };
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => update(self.progress),
        onRefresh: (self) => update(self.progress),
      });
      const t = setTimeout(() => ScrollTrigger.refresh(), 400);
      return () => clearTimeout(t);
    },
    { scope: sectionRef },
  );

  return { sectionRef, target, smooth, stage };
}

export function StoryCaption({ stages, stage, finalIndex }: { stages: StoryStage[]; stage: number; finalIndex: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[max(6rem,14svh)] z-10 px-6 md:bottom-auto md:left-[max(2.5rem,5vw)] md:right-auto md:top-1/2 md:w-[min(28rem,34vw)] md:-translate-y-1/2 md:px-0">
      {stages.map((s, i) =>
        i === finalIndex ? null : (
          <div
            key={i}
            aria-hidden={stage !== i}
            className={`absolute inset-x-6 bottom-0 transition-all duration-700 ease-[var(--ease-out-expo)] md:inset-x-0 md:bottom-auto md:top-1/2 md:-translate-y-1/2 ${
              stage === i ? "translate-y-0 opacity-100 blur-0" : stage > i ? "-translate-y-6 opacity-0 blur-sm" : "translate-y-6 opacity-0 blur-sm"
            }`}
          >
            {s.kicker && <p className="eyebrow text-brand-red">{s.kicker}</p>}
            <h3 className="display mt-3 text-5xl text-cream drop-shadow-[0_4px_30px_rgba(0,0,0,0.8)] sm:text-6xl">{s.title}</h3>
            {s.body && <p className="mt-3 max-w-sm text-base text-cream/75 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">{s.body}</p>}
          </div>
        ),
      )}
    </div>
  );
}

export function StoryRail({ stages, stage }: { stages: StoryStage[]; stage: number }) {
  return (
    <ol className="absolute right-5 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-3 md:flex" aria-hidden>
      {stages.slice(1).map((s, i) => (
        <li key={i} className="flex items-center justify-end gap-3">
          <span
            className={`text-[0.62rem] font-extrabold uppercase tracking-[0.2em] transition-opacity duration-500 ${
              stage === i + 1 ? "text-cream opacity-100" : "text-cream opacity-0"
            }`}
          >
            {s.kicker}
          </span>
          <span
            className={`block rounded-full transition-all duration-500 ${
              stage >= i + 1 ? "h-6 w-1.5 bg-brand-red" : "h-1.5 w-1.5 bg-white/30"
            }`}
          />
        </li>
      ))}
    </ol>
  );
}

export function ScrollCue({ label, visible }: { label: string; visible: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-10 z-10 flex flex-col items-center gap-3 text-cream transition-opacity duration-700 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <span className="text-[0.7rem] font-extrabold uppercase tracking-[0.35em] text-cream/70">{label}</span>
      <span className="grid size-11 animate-bounce place-items-center rounded-full ring-1 ring-white/25">
        <ArrowDownIcon size={18} />
      </span>
    </div>
  );
}

/** Keeps a failing effects pipeline from taking the whole scene down. */
export class QuietBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: Error) {
    console.warn("[3d] optional effect disabled:", e.message);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
