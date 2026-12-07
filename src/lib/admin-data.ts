import "server-only";
import { db } from "./db";
import { slugify } from "./format";

type SlugModel = "product" | "category" | "deal" | "branch";

/** Returns a slug that is unique for the given table (appends -2, -3 ... when needed). */
export async function uniqueSlug(model: SlugModel, wanted: string, excludeId?: string) {
  const base = slugify(wanted) || "item";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const where = { slug: candidate };
    let found: { id: string } | null = null;
    if (model === "product") found = await db.product.findUnique({ where, select: { id: true } });
    if (model === "category") found = await db.category.findUnique({ where, select: { id: true } });
    if (model === "deal") found = await db.deal.findUnique({ where, select: { id: true } });
    if (model === "branch") found = await db.branch.findUnique({ where, select: { id: true } });
    if (!found || found.id === excludeId) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}
