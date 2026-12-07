import { clientIp, handle, HttpError, json, parseJson } from "@/lib/http";
import { createOrder } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { orderSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const POST = handle(async (request: Request) => {
  const ip = clientIp(request);
  const limit = rateLimit(`order:${ip}`, 8, 10 * 60_000);
  if (!limit.ok) {
    throw new HttpError(429, `Too many orders from this connection. Please try again in ${Math.ceil(limit.retryAfter / 60)} min or call the branch.`);
  }
  const input = await parseJson(request, orderSchema);
  const result = await createOrder(input, { ip, userAgent: request.headers.get("user-agent") });
  return json(
    {
      orderNumber: result.orderNumber,
      token: result.publicToken,
      status: result.status,
      total: result.total,
      duplicate: result.duplicate,
    },
    result.duplicate ? 200 : 201,
  );
});
