import "server-only";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { db } from "./db";
import { ADMIN_COOKIE, SESSION_TTL_SECONDS, signAdminToken, verifyAdminToken } from "./session-token";
import { HttpError } from "./http";

export type AdminSession = { id: string; email: string; name: string; role: "OWNER" | "STAFF" };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function startAdminSession(admin: { id: string; sessionVersion: number; role: string }) {
  const token = await signAdminToken({ sub: admin.id, ver: admin.sessionVersion, role: admin.role });
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endAdminSession() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
}

/** Returns the signed-in admin, re-checked against the database (deactivation or password change revokes access). */
export async function getAdminSession(): Promise<AdminSession | null> {
  const jar = await cookies();
  const payload = await verifyAdminToken(jar.get(ADMIN_COOKIE)?.value);
  if (!payload) return null;
  const admin = await db.adminUser.findUnique({ where: { id: payload.sub } });
  if (!admin || !admin.active || admin.sessionVersion !== payload.ver) return null;
  return { id: admin.id, email: admin.email, name: admin.name, role: admin.role };
}

/**
 * Guard for admin API handlers. Blocks unauthenticated callers and, for
 * state-changing requests, cross-site requests (CSRF defence in addition to SameSite cookies).
 */
export async function requireAdmin(request: Request, opts: { ownerOnly?: boolean } = {}) {
  if (request.method !== "GET" && request.method !== "HEAD") assertSameOrigin(request);
  const session = await getAdminSession();
  if (!session) throw new HttpError(401, "Please sign in to continue.");
  if (opts.ownerOnly && session.role !== "OWNER") throw new HttpError(403, "Only the owner account can do this.");
  return session;
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Non-browser clients do not send Origin; browsers always do on cross-site POST/PATCH/DELETE.
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
      throw new HttpError(403, "Cross-site request blocked.");
    }
    return;
  }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    if (new URL(origin).host !== host) throw new HttpError(403, "Cross-site request blocked.");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(403, "Cross-site request blocked.");
  }
}
