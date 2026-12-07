import { assertSameOrigin, startAdminSession, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { clientIp, handle, HttpError, json, parseJson } from "@/lib/http";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

// A real bcrypt hash so unknown e-mails take as long as wrong passwords.
const DUMMY_HASH = "$2b$12$CwTycUXWue0Thq9StjUM0uJ8.2Q6z1vYxGEUJ1uX7sV1hDqP0qY9a";

export const POST = handle(async (request: Request) => {
  assertSameOrigin(request);
  const ip = clientIp(request);
  const ipLimit = rateLimit(`login-ip:${ip}`, 10, 15 * 60_000);
  if (!ipLimit.ok) throw new HttpError(429, `Too many sign-in attempts. Try again in ${Math.ceil(ipLimit.retryAfter / 60)} minutes.`);

  const { email, password } = await parseJson(request, loginSchema);
  const emailLimit = rateLimit(`login-email:${email}`, 8, 15 * 60_000);
  if (!emailLimit.ok) throw new HttpError(429, "Too many sign-in attempts for this account. Try again later.");

  const admin = await db.adminUser.findUnique({ where: { email } });
  const ok = await verifyPassword(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok || !admin.active) throw new HttpError(401, "Incorrect e-mail or password.");

  resetRateLimit(`login-email:${email}`);
  await db.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await startAdminSession(admin);
  return json({ ok: true, admin: { name: admin.name, email: admin.email, role: admin.role } });
});
