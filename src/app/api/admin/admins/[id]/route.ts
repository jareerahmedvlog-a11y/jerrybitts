import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json, parseJson } from "@/lib/http";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const patchSchema = z.object({ active: z.boolean() });

export const PATCH = handle(async (request: Request, ctx: Ctx) => {
  const session = await requireAdmin(request, { ownerOnly: true });
  const { id } = await ctx.params;
  if (id === session.id) throw new HttpError(422, "You cannot deactivate your own account.");
  const { active } = await parseJson(request, patchSchema);
  const admin = await db.adminUser.update({
    where: { id },
    data: { active, sessionVersion: { increment: 1 } },
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  return json({ admin });
});
