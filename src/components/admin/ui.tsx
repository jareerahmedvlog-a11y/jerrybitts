"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CloseIcon, UploadIcon } from "@/components/ui/icons";
import { uploadFile } from "@/lib/admin-client";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="display text-4xl sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-ink/60">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "", title, actions }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode }) {
  return (
    <section className={`rounded-3xl bg-white p-5 shadow-[0_1px_0_rgba(0,0,0,0.04),0_10px_30px_-20px_rgba(0,0,0,0.25)] ring-1 ring-black/5 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-5 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-extrabold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`chip whitespace-nowrap ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost"; busy?: boolean };

export function Button({ variant = "primary", busy, className = "", children, disabled, ...rest }: BtnProps) {
  const styles = {
    primary: "bg-ink text-white hover:bg-graphite",
    secondary: "bg-white text-ink ring-1 ring-black/10 hover:ring-black/30",
    danger: "bg-brand-red text-white hover:bg-brand-red-deep",
    ghost: "text-ink/70 hover:bg-ink/5",
  }[variant];
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    >
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />}
      {children}
    </button>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-[0.8rem] font-bold text-ink/80">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-ink/50">{hint}</span>}
      {error && <span className="text-xs font-semibold text-brand-red">{error}</span>}
    </label>
  );
}

export const inputCls = "field !rounded-xl !py-2.5 !text-[0.95rem]";

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl bg-ink/[0.03] px-4 py-3">
      <span>
        <span className="block text-sm font-bold">{label}</span>
        {hint && <span className="block text-xs text-ink/50">{hint}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-ink/20 transition peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-blue" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[92svh] w-full overflow-y-auto rounded-t-3xl bg-paper p-6 shadow-2xl sm:rounded-3xl ${wide ? "sm:max-w-3xl" : "sm:max-w-xl"}`}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="display text-3xl">{title}</h2>
          <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full bg-ink/5" aria-label="Close">
            <CloseIcon size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "success" | "warning"; children: ReactNode }) {
  const cls = {
    info: "bg-brand-blue/10 text-brand-blue-deep",
    error: "bg-brand-red/10 text-brand-red",
    success: "bg-emerald-500/10 text-emerald-700",
    warning: "bg-amber-500/15 text-amber-800",
  }[tone];
  return <div className={`rounded-2xl px-4 py-3 text-sm font-semibold ${cls}`}>{children}</div>;
}

export function MediaUpload({
  kind,
  value,
  onChange,
  label,
}: {
  kind: "image" | "model";
  value: string | null;
  onChange: (url: string | null) => void;
  label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handle(file: File) {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const res = await uploadFile(file, kind);
      onChange(res.url);
      if (kind === "model") {
        const kb = (n: number) => `${(n / 1024 / 1024).toFixed(2)} MB`;
        setInfo(
          res.optimized && res.originalSize
            ? `Uploaded and optimised: ${kb(res.originalSize)} → ${kb(res.size)}`
            : `Uploaded (${kb(res.size)})`,
        );
      } else {
        setInfo(`Uploaded${res.width ? ` (${res.width}×${res.height})` : ""}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[0.8rem] font-bold text-ink/80">{label}</span>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-black/15 bg-white p-3">
        {kind === "image" && value && (
          // eslint-disable-next-line @next/next/no-img-element -- preview of an uploaded file
          <img src={value} alt="" className="size-20 rounded-xl object-cover" />
        )}
        {kind === "model" && value && <code className="max-w-[16rem] truncate rounded-lg bg-ink/5 px-2 py-1 text-xs">{value.split("/").pop()}</code>}
        <input
          ref={input}
          type="file"
          className="hidden"
          accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/avif,image/gif" : ".glb,.gltf,model/gltf-binary,model/gltf+json"}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handle(f);
          }}
        />
        <Button type="button" variant="secondary" busy={busy} onClick={() => input.current?.click()}>
          <UploadIcon size={16} /> {value ? "Replace" : "Upload"} {kind === "image" ? "photo" : ".glb / .gltf"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" onClick={() => onChange(null)}>
            Remove
          </Button>
        )}
      </div>
      {info && <span className="text-xs font-semibold text-emerald-700">{info}</span>}
      {error && <span className="text-xs font-semibold text-brand-red">{error}</span>}
      <span className="text-xs text-ink/50">
        {kind === "image"
          ? "JPG, PNG, WebP or AVIF up to 10 MB. Converted to optimised WebP automatically."
          : "GLB recommended (single file). Up to 40 MB; meshes and textures are compressed automatically."}
      </span>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-black/10 p-10 text-center">
      <p className="font-extrabold">{title}</p>
      {children && <div className="text-sm text-ink/60">{children}</div>}
    </div>
  );
}
