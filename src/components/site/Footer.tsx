"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import {
  FacebookIcon,
  InstagramIcon,
  PhoneIcon,
  TikTokIcon,
  WhatsAppIcon,
  YouTubeIcon,
} from "@/components/ui/icons";
import { displayPhone, telLink, whatsappLink } from "@/lib/format";
import { useSiteData } from "@/state/site-data";
import { NAV_LINKS } from "./Header";

export function Footer() {
  const { settings, branches } = useSiteData();
  const socials = [
    { href: settings.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: settings.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { href: settings.tiktokUrl, label: "TikTok", Icon: TikTokIcon },
    { href: settings.youtubeUrl, label: "YouTube", Icon: YouTubeIcon },
  ].filter((s) => s.href);

  return (
    <footer className="relative overflow-hidden bg-ink text-cream">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 pb-28 pt-20 sm:pb-16 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr] lg:px-10">
        <div className="flex flex-col gap-5">
          <Logo src={settings.logoUrl} surface="dark" height={52} />
          <p className="accent-serif text-2xl text-cream/80">{settings.tagline.toLowerCase()}</p>
          {settings.footerText && <p className="max-w-sm text-sm text-cream/55">{settings.footerText}</p>}
          {socials.length > 0 && (
            <div className="flex gap-2">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid size-11 place-items-center rounded-full bg-white/5 ring-1 ring-white/10 transition hover:bg-brand-red"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="eyebrow text-cream/40">Explore</p>
          <ul className="mt-5 flex flex-col gap-3 text-sm font-semibold">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-cream/75 transition hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/order" className="text-cream/75 transition hover:text-white">
                Complete my order
              </Link>
            </li>
            <li>
              <Link href="/order/track" className="text-cream/75 transition hover:text-white">
                Find my order
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-cream/40">Branches</p>
          <ul className="mt-5 flex flex-col gap-3 text-sm font-semibold">
            {branches.map((b) => (
              <li key={b.id}>
                <Link href={`/branches#${b.slug}`} className="text-cream/75 transition hover:text-white">
                  {b.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-4">
          <p className="eyebrow text-cream/40">Talk to us</p>
          {settings.contactPhone && (
            <a href={telLink(settings.contactPhone)} className="flex items-center gap-3 text-lg font-bold">
              <PhoneIcon size={20} className="text-brand-red" /> {displayPhone(settings.contactPhone)}
            </a>
          )}
          {settings.whatsappNumber && (
            <a
              href={whatsappLink(settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-lg font-bold"
            >
              <WhatsAppIcon size={20} className="text-brand-blue" /> WhatsApp us
            </a>
          )}
          {settings.operatingHours && <p className="text-sm text-cream/60">{settings.operatingHours}</p>}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-6 py-6 text-xs text-cream/40 sm:flex-row sm:justify-between lg:px-10">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          <p>Prices in Pakistani Rupees (PKR).</p>
        </div>
      </div>
    </footer>
  );
}
