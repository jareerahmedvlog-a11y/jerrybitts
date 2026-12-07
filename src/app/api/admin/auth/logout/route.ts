import { assertSameOrigin, endAdminSession } from "@/lib/auth";
import { handle, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export const POST = handle(async (request: Request) => {
  assertSameOrigin(request);
  await endAdminSession();
  return json({ ok: true });
});
