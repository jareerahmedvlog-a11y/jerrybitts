import { db } from "@/lib/db";
import { clientIp, handle, HttpError, json, parseJson } from "@/lib/http";
import { getMenuData } from "@/lib/menu";
import { quoteSelection } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";
import { quoteSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Authoritative price check used by the order review screen. */
export const POST = handle(async (request: Request) => {
  const limit = rateLimit(`quote:${clientIp(request)}`, 120, 60_000);
  if (!limit.ok) throw new HttpError(429, "Too many requests. Please slow down.");
  const body = await parseJson(request, quoteSchema);
  const [menu, settings] = await Promise.all([getMenuData(), db.siteSettings.findUnique({ where: { id: 1 } })]);
  const quote = quoteSelection(body.lines, menu, {
    fulfillment: body.fulfillment ?? null,
    deliveryFee: settings?.deliveryFee ?? 0,
    freeDeliveryMinimum: settings?.freeDeliveryMinimum ?? null,
    minimumOrderAmount: settings?.minimumOrderAmount ?? 0,
  });
  return json({ quote });
});
