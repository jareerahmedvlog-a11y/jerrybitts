import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  const admin = await requireAdmin(request);
  const settings = await db.siteSettings.findUnique({ where: { id: 1 }, select: { orderSoundEnabled: true } });
  return json({ admin, orderSoundEnabled: settings?.orderSoundEnabled ?? true });
});
