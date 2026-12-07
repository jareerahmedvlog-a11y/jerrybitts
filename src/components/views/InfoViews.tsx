"use client";

import { BranchCard } from "@/components/sections/BranchCards";
import { SectionHeading } from "@/components/sections/SectionHeading";
import {
  ClockIcon,
  FacebookIcon,
  InstagramIcon,
  PhoneIcon,
  PinIcon,
  TikTokIcon,
  WhatsAppIcon,
  YouTubeIcon,
} from "@/components/ui/icons";
import { displayPhone, mapsLink, telLink, whatsappLink } from "@/lib/format";
import { useExperience } from "@/state/experience";
import { useSiteData } from "@/state/site-data";

export function BranchesView() {
  const { branches } = useSiteData();
  const { mode } = useExperience();
  const dark = mode === "3d";
  return (
    <section className={`pt-[var(--header-h)] ${dark ? "bg-ink text-cream" : "bg-paper"}`}>
      <div className="mx-auto max-w-[1400px] px-6 pb-28 pt-14 lg:px-10">
        <SectionHeading
          tone={dark ? "dark" : "light"}
          eyebrow="Our branches"
          title="Find us in Karachi"
          description="Pick a branch to order from, call ahead, or get directions."
          className="mb-12"
        />
        {branches.length === 0 ? (
          <p className="rounded-3xl bg-cream p-10 text-center font-semibold">Branch details are being updated.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {branches.map((b, i) => (
              <BranchCard key={b.id} branch={b} index={i} tone={dark ? "dark" : "light"} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ContactView() {
  const { settings, branches } = useSiteData();
  const { mode } = useExperience();
  const dark = mode === "3d";
  const card = dark ? "bg-charcoal ring-white/10" : "bg-white shadow-[0_20px_50px_-30px_rgba(0,0,0,0.3)] ring-black/5";
  const socials = [
    { href: settings.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: settings.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { href: settings.tiktokUrl, label: "TikTok", Icon: TikTokIcon },
    { href: settings.youtubeUrl, label: "YouTube", Icon: YouTubeIcon },
  ].filter((s) => s.href);

  return (
    <section className={`pt-[var(--header-h)] ${dark ? "bg-ink text-cream" : "bg-paper"}`}>
      <div className="mx-auto max-w-[1400px] px-6 pb-28 pt-14 lg:px-10">
        <SectionHeading tone={dark ? "dark" : "light"} eyebrow="Contact" title="Talk to us" description="Questions, large orders or feedback - we're a call or a message away." className="mb-12" />
        <div className="grid gap-6 lg:grid-cols-3">
          {settings.contactPhone && (
            <a href={telLink(settings.contactPhone)} className={`group flex flex-col gap-4 rounded-[28px] p-8 ring-1 transition hover:-translate-y-1 ${card}`}>
              <span className="grid size-14 place-items-center rounded-full bg-brand-red text-white">
                <PhoneIcon size={24} />
              </span>
              <span className="eyebrow opacity-50">Call us</span>
              <span className="display text-4xl">{displayPhone(settings.contactPhone)}</span>
            </a>
          )}
          {settings.whatsappNumber && (
            <a
              href={whatsappLink(settings.whatsappNumber, "Hi Jerry Bites!")}
              target="_blank"
              rel="noopener noreferrer"
              className={`group flex flex-col gap-4 rounded-[28px] p-8 ring-1 transition hover:-translate-y-1 ${card}`}
            >
              <span className="grid size-14 place-items-center rounded-full bg-brand-blue text-white">
                <WhatsAppIcon size={24} />
              </span>
              <span className="eyebrow opacity-50">WhatsApp</span>
              <span className="display text-4xl">Message us</span>
            </a>
          )}
          <div className={`flex flex-col gap-4 rounded-[28px] p-8 ring-1 ${card}`}>
            <span className="grid size-14 place-items-center rounded-full bg-ink text-white ring-1 ring-white/20">
              <ClockIcon size={24} />
            </span>
            <span className="eyebrow opacity-50">Hours</span>
            <span className="text-lg font-semibold">{settings.operatingHours ?? "Timings vary by branch - see below or call ahead."}</span>
            {socials.length > 0 && (
              <div className="mt-2 flex gap-2">
                {socials.map(({ href, label, Icon }) => (
                  <a key={label} href={href!} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-11 place-items-center rounded-full ring-1 ring-current/20 hover:bg-brand-red hover:text-white">
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <h2 className="display mb-6 mt-20 text-4xl">Branches</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {branches.map((b) => (
            <li key={b.id} className={`flex flex-col gap-2 rounded-3xl p-6 ring-1 ${card}`}>
              <p className="text-lg font-extrabold">{b.name}</p>
              <a href={b.mapUrl ?? mapsLink(b.address)} target="_blank" rel="noopener noreferrer" className="flex gap-2 text-sm opacity-75 hover:opacity-100">
                <PinIcon size={16} className="mt-0.5 shrink-0 text-brand-red" /> {b.address}
              </a>
              {b.phone && (
                <a href={telLink(b.phone)} className="flex gap-2 text-sm font-bold">
                  <PhoneIcon size={16} className="mt-0.5 shrink-0 text-brand-red" /> {displayPhone(b.phone)}
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
