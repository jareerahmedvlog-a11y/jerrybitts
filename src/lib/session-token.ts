import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE = "jb_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

export type AdminTokenPayload = { sub: string; ver: number; role: string };

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(payload: AdminTokenPayload) {
  return new SignJWT({ ver: payload.ver, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .setIssuer("jerry-bites-express")
    .setAudience("jb-admin")
    .sign(secretKey());
}

export async function verifyAdminToken(token: string | undefined | null): Promise<AdminTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: "jerry-bites-express",
      audience: "jb-admin",
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string" || typeof payload.ver !== "number") return null;
    return { sub: payload.sub, ver: payload.ver, role: String(payload.role ?? "STAFF") };
  } catch {
    return null;
  }
}
