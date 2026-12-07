import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // Server-side check in addition to the proxy: a revoked or changed session never renders the panel.
  const admin = await getAdminSession();
  if (!admin) redirect("/api/admin/auth/expired");
  const settings = await db.siteSettings.findUnique({ where: { id: 1 }, select: { orderSoundEnabled: true } });
  return (
    <AdminShell admin={admin} soundSetting={settings?.orderSoundEnabled ?? true}>
      {children}
    </AdminShell>
  );
}
