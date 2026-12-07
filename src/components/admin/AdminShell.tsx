"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import {
  BellIcon,
  CloseIcon,
  ExternalIcon,
  GridIcon,
  HomeIcon,
  LayersIcon,
  LogoutIcon,
  MenuIcon,
  ReceiptIcon,
  SettingsIcon,
  StoreIcon,
  TagIcon,
  UserIcon,
} from "@/components/ui/icons";
import { api } from "@/lib/admin-client";
import { formatPKR, timeAgo } from "@/lib/format";

type Admin = { id: string; name: string; email: string; role: "OWNER" | "STAFF" };
type FeedOrder = { id: string; orderNumber: string; customerName: string; total: number; branchName: string; fulfillment: string; createdAt: string };

type AdminCtx = { admin: Admin; newCount: number; refreshFeed: () => void };
const Ctx = createContext<AdminCtx | null>(null);
export const useAdmin = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAdmin outside AdminShell");
  return c;
};

const NAV = [
  { href: "/admin", label: "Dashboard", Icon: HomeIcon },
  { href: "/admin/orders", label: "Orders", Icon: ReceiptIcon, badge: true },
  { href: "/admin/products", label: "Products", Icon: GridIcon },
  { href: "/admin/categories", label: "Categories", Icon: LayersIcon },
  { href: "/admin/deals", label: "Deals", Icon: TagIcon },
  { href: "/admin/branches", label: "Branches", Icon: StoreIcon },
  { href: "/admin/settings", label: "Settings", Icon: SettingsIcon },
  { href: "/admin/account", label: "Account", Icon: UserIcon },
];

function chime(ctx: AudioContext) {
  const now = ctx.currentTime;
  [880, 1174.7, 1568].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = f;
    const t = now + i * 0.16;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.75);
  });
}

export function AdminShell({ admin, soundSetting, children }: { admin: Admin; soundSetting: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const [incoming, setIncoming] = useState<FeedOrder[]>([]);
  const [soundOn, setSoundOn] = useState(soundSetting);
  const [audioReady, setAudioReady] = useState(false);
  const since = useRef<string | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const baseTitle = useRef<string>("");

  useEffect(() => {
    const saved = localStorage.getItem("jb_admin_sound");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- per-device preference read after mount
    if (saved !== null) setSoundOn(saved === "1" && soundSetting);
    baseTitle.current = document.title.replace(/^\(\d+\)\s*/, "");
  }, [soundSetting]);

  // Browsers only allow audio after a user gesture: unlock on the first click anywhere.
  useEffect(() => {
    const unlock = () => {
      try {
        audio.current ??= new AudioContext();
        audio.current.resume().then(() => setAudioReady(true));
      } catch {
        // no audio support
      }
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const poll = useCallback(async () => {
    try {
      const qs = since.current ? `?since=${encodeURIComponent(since.current)}` : "";
      const data = await api<{ newCount: number; latest: FeedOrder[]; serverTime: string }>(`/api/admin/orders/feed${qs}`);
      setNewCount(data.newCount);
      if (since.current && data.latest.length > 0) {
        setIncoming((prev) => [...data.latest, ...prev].slice(0, 5));
        if (soundOn && audio.current && audio.current.state === "running") chime(audio.current);
        window.dispatchEvent(new CustomEvent("jb:new-orders"));
      }
      since.current = data.serverTime;
    } catch {
      // keep polling; transient network errors are expected on phones
    }
  }, [soundOn]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    document.title = newCount > 0 ? `(${newCount}) New orders - Jerry Bites Admin` : baseTitle.current || "Jerry Bites Admin";
  }, [newCount, pathname]);

  async function logout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ href, label, Icon, badge }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setMenuOpen(false)}
          className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition ${
            isActive(href) ? "bg-white text-ink" : "text-cream/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon size={18} />
          <span className="flex-1">{label}</span>
          {badge && newCount > 0 && (
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-brand-red px-1.5 text-xs text-white">{newCount}</span>
          )}
        </Link>
      ))}
    </nav>
  );

  return (
    <Ctx.Provider value={{ admin, newCount, refreshFeed: poll }}>
      <div className="min-h-svh bg-[#f4f1ec] text-ink lg:pl-72">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col gap-6 bg-ink p-5 text-cream lg:flex">
          <Link href="/admin" className="px-2 pt-2">
            <Logo surface="dark" height={40} />
          </Link>
          <p className="px-3 text-[0.65rem] font-extrabold uppercase tracking-[0.25em] text-cream/40">Restaurant admin</p>
          {nav}
          <div className="mt-auto flex flex-col gap-2 rounded-2xl bg-white/5 p-4 text-sm">
            <p className="font-bold">{admin.name}</p>
            <p className="truncate text-xs text-cream/50">{admin.email}</p>
            <div className="mt-2 flex gap-2">
              <a href="/" target="_blank" className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20">
                <ExternalIcon size={14} /> Site
              </a>
              <button type="button" onClick={logout} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-xs font-bold hover:bg-brand-red">
                <LogoutIcon size={14} /> Sign out
              </button>
            </div>
          </div>
        </aside>

        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-black/5 bg-[#f4f1ec]/90 px-4 py-3 backdrop-blur lg:hidden">
          <button type="button" onClick={() => setMenuOpen(true)} className="grid size-11 place-items-center rounded-full bg-ink text-white" aria-label="Open admin menu">
            <MenuIcon />
          </button>
          <Logo height={34} />
          {newCount > 0 && (
            <Link href="/admin/orders?status=NEW" className="ml-auto chip bg-brand-red text-white">
              <BellIcon size={14} /> {newCount} new
            </Link>
          )}
        </header>

        {menuOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setMenuOpen(false)}>
            <aside className="flex h-full w-72 flex-col gap-6 bg-ink p-5 text-cream" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <Logo surface="dark" height={34} />
                <button type="button" onClick={() => setMenuOpen(false)} className="grid size-10 place-items-center rounded-full bg-white/10" aria-label="Close menu">
                  <CloseIcon size={18} />
                </button>
              </div>
              {nav}
              <button type="button" onClick={logout} className="mt-auto flex items-center justify-center gap-2 rounded-full bg-white/10 px-4 py-3 text-sm font-bold">
                <LogoutIcon size={16} /> Sign out
              </button>
            </aside>
          </div>
        )}

        <div className="mx-auto max-w-[1400px] px-4 pb-24 pt-6 sm:px-8 lg:pt-10">
          {newCount > 0 && !pathname.startsWith("/admin/orders") && (
            <Link
              href="/admin/orders?status=NEW"
              className="mb-6 flex items-center gap-3 rounded-2xl bg-brand-red px-5 py-4 text-white shadow-lg transition hover:bg-brand-red-deep"
            >
              <span className="relative grid size-9 place-items-center rounded-full bg-white/20">
                <BellIcon size={18} />
                <span className="absolute -right-0.5 -top-0.5 size-3 animate-ping rounded-full bg-white" />
              </span>
              <span className="flex-1 font-extrabold">
                {newCount} new order{newCount === 1 ? "" : "s"} waiting to be accepted
              </span>
              <span className="text-sm font-bold underline">Review now</span>
            </Link>
          )}
          {soundSetting && (!audioReady || !soundOn) && (
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const next = audioReady ? !soundOn : true;
                  setSoundOn(next);
                  localStorage.setItem("jb_admin_sound", next ? "1" : "0");
                  audio.current ??= new AudioContext();
                  audio.current.resume().then(() => {
                    setAudioReady(true);
                    if (next && audio.current) chime(audio.current);
                  });
                }}
                className="chip bg-white text-ink ring-1 ring-black/10"
              >
                <BellIcon size={13} /> {soundOn ? "Click to enable order sound" : "Order sound is off - turn on"}
              </button>
            </div>
          )}
          {children}
        </div>

        <div className="fixed bottom-4 right-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
          {incoming.map((o) => (
            <Link
              key={o.id}
              href={`/admin/orders/${o.id}`}
              onClick={() => setIncoming((list) => list.filter((x) => x.id !== o.id))}
              className="animate-fade-up rounded-2xl bg-ink p-4 text-white shadow-2xl ring-1 ring-white/10"
            >
              <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-brand-red">
                <BellIcon size={14} /> New order
              </p>
              <p className="mt-1 text-lg font-extrabold">{o.orderNumber}</p>
              <p className="text-sm text-white/70">
                {o.customerName} · {formatPKR(o.total)} · {o.branchName} · {timeAgo(o.createdAt)}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </Ctx.Provider>
  );
}
