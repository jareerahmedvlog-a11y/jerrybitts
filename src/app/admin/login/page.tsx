import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function AdminLoginPage() {
  return (
    <div className="relative grid min-h-svh place-items-center overflow-hidden bg-ink px-4 py-16 text-cream">
      <div className="pointer-events-none absolute left-1/2 top-1/3 size-[40rem] -translate-x-1/2 rounded-full bg-brand-red/20 blur-[140px]" />
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
