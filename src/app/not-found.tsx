import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <div className="grid min-h-svh place-items-center bg-ink px-6 text-center text-cream">
      <div className="flex flex-col items-center gap-6">
        <Logo surface="dark" height={56} />
        <p className="display text-[7rem] leading-none text-brand-red">404</p>
        <h1 className="display text-4xl">This page isn&apos;t on the menu</h1>
        <p className="max-w-md text-cream/60">The link may be old or mistyped. Our food, however, is right where you left it.</p>
        <div className="flex gap-3">
          <Link href="/" className="btn-primary">
            Back home
          </Link>
          <Link href="/menu" className="btn-ghost">
            See the menu
          </Link>
        </div>
      </div>
    </div>
  );
}
