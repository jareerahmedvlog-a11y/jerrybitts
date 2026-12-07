"use client";

import { useRouter } from "next/navigation";
import { ClockIcon, ExternalIcon, PhoneIcon, PinIcon, StoreIcon, TruckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { displayPhone, mapsLink, telLink, whatsappLink } from "@/lib/format";
import type { PublicBranch } from "@/lib/types";
import { useSelection } from "@/state/selection";

export function BranchCard({ branch, index, tone = "light" }: { branch: PublicBranch; index: number; tone?: "light" | "dark" }) {
  const { setBranch, branchId } = useSelection();
  const router = useRouter();
  const dark = tone === "dark";
  const chosen = branchId === branch.id;
  return (
    <article
      id={branch.slug}
      className={`relative flex scroll-mt-32 flex-col gap-5 overflow-hidden rounded-[28px] p-7 ring-1 ${
        dark ? "bg-charcoal text-cream ring-white/10" : "bg-white text-ink shadow-[0_20px_50px_-30px_rgba(0,0,0,0.3)] ring-black/5"
      } ${chosen ? "!ring-2 !ring-brand-blue" : ""}`}
    >
      <span className={`display absolute -right-2 -top-6 text-[8rem] leading-none ${dark ? "text-white/[0.04]" : "text-ink/[0.04]"}`}>
        0{index + 1}
      </span>
      <div>
        <p className="eyebrow text-brand-red">{branch.area ?? branch.city}</p>
        <h3 className="display mt-2 text-4xl">{branch.name}</h3>
      </div>
      <div className={`flex flex-col gap-3 text-sm ${dark ? "text-cream/75" : "text-ink/75"}`}>
        <p className="flex gap-3">
          <PinIcon size={18} className="mt-0.5 shrink-0 text-brand-red" />
          {branch.address}
        </p>
        <p className="flex gap-3">
          <ClockIcon size={18} className="mt-0.5 shrink-0 text-brand-red" />
          <span>
            {branch.hours ?? "Timings coming soon"}
            {(!branch.hours || !branch.hoursVerified) && branch.phone && (
              <span className="block text-xs opacity-60">Please call ahead to confirm timings.</span>
            )}
          </span>
        </p>
        <p className="flex flex-wrap gap-2">
          {branch.deliveryAvailable && (
            <span className={`chip ${dark ? "bg-white/10" : "bg-cream"}`}>
              <TruckIcon size={13} /> Delivery
            </span>
          )}
          {branch.takeawayAvailable && (
            <span className={`chip ${dark ? "bg-white/10" : "bg-cream"}`}>
              <StoreIcon size={13} /> Takeaway
            </span>
          )}
          {!branch.acceptingOrders && <span className="chip bg-brand-red/15 text-brand-red">Online orders paused</span>}
        </p>
      </div>
      <div className="mt-auto flex flex-wrap gap-2 pt-2">
        {branch.phone && (
          <a href={telLink(branch.phone)} className="btn-ghost !min-h-0 !px-4 !py-2.5 !text-[0.7rem]">
            <PhoneIcon size={15} /> {displayPhone(branch.phone)}
          </a>
        )}
        {branch.whatsapp && (
          <a
            href={whatsappLink(branch.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost !min-h-0 !px-4 !py-2.5 !text-[0.7rem]"
          >
            <WhatsAppIcon size={15} /> WhatsApp
          </a>
        )}
        <a
          href={branch.mapUrl ?? mapsLink(branch.address)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost !min-h-0 !px-4 !py-2.5 !text-[0.7rem]"
        >
          <ExternalIcon size={15} /> Directions
        </a>
        {branch.acceptingOrders && (
          <button
            type="button"
            onClick={() => {
              setBranch(branch.id);
              router.push("/menu");
            }}
            className="btn-need !min-h-0 !py-2.5 !text-[0.7rem]"
          >
            {chosen ? "Ordering from here" : "Order from here"}
          </button>
        )}
      </div>
    </article>
  );
}
