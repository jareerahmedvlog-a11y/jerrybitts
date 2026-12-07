"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

let redirecting = false;

/** JSON fetch for admin APIs. A rejected session is cleared and sent back to the login page. */
export async function api<T = unknown>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...(headers ?? {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: "no-store",
  });
  if (res.status === 401 && !redirecting) {
    redirecting = true;
    await fetch("/api/admin/auth/logout", { method: "POST" }).catch(() => undefined);
    // A full page load is intentional here: it discards all client state from the expired session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
    throw new ApiError(401, "Session expired");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? `Request failed (${res.status})`, data?.details?.fieldErrors ?? {});
  }
  return data as T;
}

export function useApi<T>(url: string | null, opts: { interval?: number } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [nonce, setNonce] = useState(0);
  const silentNext = useRef(false);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const run = async (silent: boolean) => {
      if (!silent) setLoading(true);
      try {
        const d = await api<T>(url);
        if (!cancelled) {
          setData(d);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run(silentNext.current);
    silentNext.current = false;
    const id = opts.interval
      ? setInterval(() => {
          if (document.visibilityState === "visible") run(true);
        }, opts.interval)
      : null;
    return () => {
      cancelled = true;
      if (id) clearInterval(id);
    };
  }, [url, opts.interval, nonce]);

  const reload = useCallback((silent = false) => {
    silentNext.current = silent;
    setNonce((n) => n + 1);
  }, []);

  return { data, error, loading, reload, setData };
}

export async function uploadFile(file: File, kind: "image" | "model") {
  const form = new FormData();
  form.append("file", file);
  form.append("kind", kind);
  return api<{ url: string; size: number; originalSize?: number; optimized?: boolean; width?: number; height?: number }>(
    "/api/admin/uploads",
    { method: "POST", body: form },
  );
}

/** Formats a Date/ISO string for <input type="datetime-local"> in Pakistan time. */
export function toLocalInput(value: string | Date | null | undefined) {
  if (!value) return "";
  const d = new Date(value);
  const pkt = new Date(d.getTime() + 5 * 60 * 60 * 1000);
  return pkt.toISOString().slice(0, 16);
}

/** Converts a datetime-local value (entered in Pakistan time) to ISO. */
export function fromLocalInput(value: string) {
  if (!value) return null;
  return new Date(`${value}:00+05:00`).toISOString();
}
