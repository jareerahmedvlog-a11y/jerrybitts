import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, json, parseJson } from "@/lib/http";
import { settingsSchema } from "@/lib/validation";
import { whatsappConfigured } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  await requireAdmin(request);
  const settings =
    (await db.siteSettings.findUnique({ where: { id: 1 } })) ?? (await db.siteSettings.create({ data: { id: 1 } }));
  return json({ settings, whatsappApiConfigured: whatsappConfigured() });
});

export const PATCH = handle(async (request: Request) => {
  await requireAdmin(request, { ownerOnly: true });
  const data = await parseJson(request, settingsSchema);
  const settings = await db.siteSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  return json({ settings, whatsappApiConfigured: whatsappConfigured() });
});
