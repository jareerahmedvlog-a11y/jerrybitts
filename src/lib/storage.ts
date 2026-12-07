import "server-only";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";

/**
 * File storage for uploaded images and 3D models.
 *
 * - "local" (default): files are written to UPLOAD_DIR and served by /media/[...key].
 *   Use on a VPS / container with a persistent disk.
 * - "supabase": set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET
 *   (a public bucket). Use on serverless hosts where the local disk is not persistent.
 */
export type StoredFile = { url: string; storageKey: string };

const driver = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : "local";

export function uploadRoot() {
  // turbopackIgnore: uploads live outside the build output; do not trace the whole project.
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads");
}

export function safeLocalPath(key: string) {
  const root = uploadRoot();
  // turbopackIgnore: key is validated below against the upload root.
  const resolved = path.resolve(/* turbopackIgnore: true */ root, key);
  if (!resolved.startsWith(root + path.sep)) return null;
  return resolved;
}

export async function storeFile(key: string, data: Buffer | Uint8Array, contentType: string): Promise<StoredFile> {
  if (driver === "supabase") {
    const base = process.env.SUPABASE_URL!.replace(/\/$/, "");
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "media";
    const res = await fetch(`${base}/storage/v1/object/${bucket}/${key}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "x-upsert": "true",
      },
      body: new Uint8Array(data),
    });
    if (!res.ok) throw new Error(`Supabase upload failed (${res.status}): ${await res.text()}`);
    return { url: `${base}/storage/v1/object/public/${bucket}/${key}`, storageKey: key };
  }

  const target = safeLocalPath(key);
  if (!target) throw new Error("Invalid storage key");
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
  return { url: `/media/${key}`, storageKey: key };
}

export async function readLocalFile(key: string) {
  const target = safeLocalPath(key);
  if (!target) return null;
  try {
    const info = await stat(target);
    if (!info.isFile()) return null;
    return { data: await readFile(target), size: info.size, mtime: info.mtime };
  } catch {
    return null;
  }
}
