"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand/Logo";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Sign-in failed.");
        setBusy(false);
        return;
      }
      const next = params.get("next");
      // Only allow redirects back into the admin area.
      router.replace(next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
      router.refresh();
    } catch {
      setError("Connection problem. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="relative w-full max-w-md rounded-[32px] bg-paper p-8 text-ink shadow-2xl sm:p-10">
      <Logo height={56} />
      <h1 className="display mt-8 text-4xl">Admin sign in</h1>
      <p className="mt-2 text-sm text-ink/60">Restaurant staff only. Orders, menu, deals and branches.</p>
      <div className="mt-8 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">E-mail</span>
          <input className="field" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">Password</span>
          <input
            className="field"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && (
          <p className="rounded-xl bg-brand-red/10 px-4 py-3 text-sm font-semibold text-brand-red" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn-primary mt-2 w-full">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </div>
    </form>
  );
}
