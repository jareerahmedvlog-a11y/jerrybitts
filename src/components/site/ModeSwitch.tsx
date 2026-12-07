"use client";

import { CubeIcon, ImageIcon } from "@/components/ui/icons";
import { useExperience } from "@/state/experience";

export function ModeSwitch({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const { mode, setMode, can3d, canNormal, capability } = useExperience();
  if (!can3d || !canNormal) {
    if (!capability.webgl && capability.checked && !compact) {
      return <span className={`text-xs opacity-60 ${className}`}>3D not supported on this device</span>;
    }
    return null;
  }
  const dark = mode === "3d";
  const item = (value: "3d" | "normal", label: string, icon: React.ReactNode) => {
    const active = mode === value;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={active}
        onClick={() => !active && setMode(value, { scroll: true })}
        className={`relative z-10 flex items-center gap-1.5 rounded-full py-1.5 text-[0.7rem] font-extrabold uppercase tracking-[0.12em] transition-colors ${compact ? "w-10" : "w-[5.6rem]"} ${
          active ? (dark ? "text-ink" : "text-white") : dark ? "text-cream/70 hover:text-cream" : "text-ink/60 hover:text-ink"
        }`}
      >
        {icon}
        {!compact && label}
        {compact && <span className="sr-only">{label}</span>}
      </button>
    );
  };
  return (
    <div
      role="radiogroup"
      aria-label="Viewing experience"
      className={`relative inline-grid grid-cols-2 items-center rounded-full p-1 [&>button]:justify-center ${dark ? "bg-white/10 ring-1 ring-white/15" : "bg-ink/[0.06] ring-1 ring-ink/10"} ${className}`}
    >
      <span
        aria-hidden
        className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full transition-transform duration-500 ease-[var(--ease-out-expo)] ${
          dark ? "translate-x-0 bg-cream" : "translate-x-full bg-ink"
        }`}
        style={{ left: 4 }}
      />
      {item("3d", "3D", <CubeIcon size={14} />)}
      {item("normal", "Normal", <ImageIcon size={14} />)}
    </div>
  );
}
