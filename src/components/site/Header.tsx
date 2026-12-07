"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { ClocheIcon, CloseIcon, MenuIcon, PhoneIcon, WhatsAppIcon } from "@/components/ui/icons";
import { formatPKR, telLink, whatsappLink } from "@/lib/format";
import { useExperience } from "@/state/experience";
import { useSelection } from "@/state/selection";
import { useSiteData } from "@/state/site-data";
import { ModeSwitch } from "./ModeSwitch";

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Explore Menu" },
  { href: "/deals", label: "Special Deals" },
  { href: "/our-food", label: "Our Food" },
  { href: "/branches", label: "Our Branches" },
  { href: "/order/track", label: "Find Order" },
  { href: "/contact", label: "Contact" },
];

function SelectionIndicator() {
  const { count, quote, setPanelOpen, pulse, hydrated } = useSelection();
  const { mode } = useExperience();
  const dark = mode === "3d";
  return (
    <button
      type="button"
      onClick={() => setPanelOpen(true)}
      className={`group relative flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-3 transition ${
        dark ? "bg-white/10 ring-1 ring-white/15 hover:bg-white/15" : "bg-ink text-white hover:bg-graphite"
      }`}
      aria-label={`My selection: ${count} item${count === 1 ? "" : "s"}`}
    >
      <span
        key={pulse}
        className={`grid size-8 place-items-center rounded-full ${count > 0 ? "bg-brand-red text-white" : dark ? "bg-white/10" : "bg-white/10"} ${pulse ? "animate-pop" : ""}`}
      >
        <ClocheIcon size={18} />
      </span>
      <span className="flex flex-col items-start leading-none">
        <span className="text-[0.6rem] font-extrabold uppercase tracking-[0.18em] opacity-70">My selection</span>
        <span className="mt-1 text-sm font-extrabold">
          {hydrated ? (count > 0 ? `${count} · ${formatPKR(quote.subtotal)}` : "Empty") : "\u00a0"}
        </span>
      </span>
    </button>
  );
}

export function Header() {
  const pathname = usePathname();
  const { mode } = useExperience();
  const { settings } = useSiteData();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const dark = mode === "3d";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-500 ${
          scrolled || open
            ? dark
              ? "bg-ink/75 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl"
              : "bg-paper/85 shadow-[0_1px_0_rgba(0,0,0,0.06)] backdrop-blur-xl"
            : "bg-transparent"
        } ${dark ? "text-cream" : "text-ink"}`}
      >
        {settings.promoBannerActive && settings.promoBannerText && (
          <div className="flex h-9 items-center justify-center bg-brand-red px-4 text-center text-[0.72rem] font-extrabold uppercase tracking-[0.14em] text-white">
            {settings.promoBannerLink ? (
              <Link href={settings.promoBannerLink} className="truncate underline-offset-4 hover:underline">
                {settings.promoBannerText}
              </Link>
            ) : (
              <span className="truncate">{settings.promoBannerText}</span>
            )}
          </div>
        )}
        <div className="mx-auto flex h-[72px] max-w-[1400px] items-center gap-4 px-4 sm:px-6 lg:px-10">
          <Link href="/" className="shrink-0" aria-label="Jerry Bites Express home" onClick={() => setOpen(false)}>
            <Logo src={settings.logoUrl} surface={dark ? "dark" : "light"} height={dark ? 34 : 44} priority />
          </Link>
          <nav aria-label="Main" className="mx-auto hidden items-center gap-1 xl:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`relative rounded-full px-3.5 py-2 text-[0.8rem] font-bold tracking-wide transition ${
                  isActive(l.href) ? "" : "opacity-65 hover:opacity-100"
                }`}
              >
                {l.label}
                {isActive(l.href) && <span className="absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full bg-brand-red" />}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-3 xl:ml-0">
            <ModeSwitch className="hidden md:inline-flex" />
            <ModeSwitch compact className="md:hidden" />
            <SelectionIndicator />
            <button
              type="button"
              className={`grid size-11 place-items-center rounded-full xl:hidden ${dark ? "bg-white/10" : "bg-ink/[0.06]"}`}
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-nav"
        className={`fixed inset-0 z-40 flex flex-col px-6 pb-8 pt-24 transition-[opacity,visibility] duration-500 xl:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        } ${dark ? "bg-ink text-cream" : "bg-paper text-ink"}`}
        aria-hidden={!open}
      >
        <nav aria-label="Mobile" className="flex flex-col">
          {NAV_LINKS.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className={`display flex items-center justify-between border-b py-4 text-[2.4rem] transition-[transform,opacity] duration-700 ${
                dark ? "border-white/10" : "border-black/10"
              } ${open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"} ${isActive(l.href) ? "text-brand-red" : ""}`}
              style={{ transitionDelay: open ? `${80 + i * 45}ms` : "0ms" }}
            >
              {l.label}
              <span className="text-sm font-sans font-bold opacity-40">0{i + 1}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-4 pt-8">
          <ModeSwitch />
          <div className="flex gap-3">
            {settings.contactPhone && (
              <a href={telLink(settings.contactPhone)} className="btn-ghost flex-1" tabIndex={open ? 0 : -1}>
                <PhoneIcon size={16} /> Call
              </a>
            )}
            {settings.whatsappNumber && (
              <a
                href={whatsappLink(settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost flex-1"
                tabIndex={open ? 0 : -1}
              >
                <WhatsAppIcon size={16} /> WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
