import { hashPassword, requireAdmin, startAdminSession, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";
import { accountSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const PATCH = handle(async (request: Request) => {
  const session = await requireAdmin(request);
  const body = await parseJson(request, accountSchema);
  const admin = await db.adminUser.findUniqueOrThrow({ where: { id: session.id } });
  if (!(await verifyPassword(body.currentPassword, admin.passwordHash))) {
    throw new HttpError(422, "Current password is incorrect.", { fieldErrors: { currentPassword: "Incorrect password." } });
  }
  const changingPassword = Boolean(body.newPassword);
  const updated = await db.adminUser.update({
    where: { id: admin.id },
    data: {
      name: body.name,
      email: body.email,
      ...(changingPassword
        ? { passwordHash: await hashPassword(body.newPassword!), sessionVersion: { increment: 1 } }
        : {}),
    },
  });
  // A password change signs out every other device; keep this one signed in.
  if (changingPassword) await startAdminSession(updated);
  return json({ ok: true, admin: { name: updated.name, email: updated.email, role: updated.role } });
});
