import { NextResponse } from "next/server";
import { ADMIN_COOKIE } from "@/lib/session-token";

export const dynamic = "force-dynamic";

/** Clears a signed-but-revoked session cookie, then sends the visitor to the login page. */
export function GET(request: Request) {
  const res = NextResponse.redirect(new URL("/admin/login", request.url));
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}
