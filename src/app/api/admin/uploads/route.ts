import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, HttpError, json } from "@/lib/http";
import { processImageUpload, processModelUpload } from "@/lib/uploads";

export const dynamic = "force-dynamic";

export const POST = handle(async (request: Request) => {
  await requireAdmin(request);
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new HttpError(400, "Upload could not be read.");
  }
  const file = form.get("file");
  const kind = form.get("kind");
  if (!(file instanceof File) || file.size === 0) throw new HttpError(400, "Choose a file to upload.");
  if (kind !== "image" && kind !== "model") throw new HttpError(400, "Unknown upload type.");

  if (kind === "image") {
    const result = await processImageUpload(file);
    await db.media.upsert({
      where: { url: result.url },
      update: {},
      create: {
        kind: "IMAGE",
        url: result.url,
        storageKey: result.storageKey,
        originalName: file.name.slice(0, 200),
        mimeType: result.mimeType,
        size: result.size,
        width: result.width,
        height: result.height,
      },
    });
    return json({ url: result.url, width: result.width, height: result.height, size: result.size }, 201);
  }

  const result = await processModelUpload(file);
  await db.media.upsert({
    where: { url: result.url },
    update: {},
    create: {
      kind: "MODEL",
      url: result.url,
      storageKey: result.storageKey,
      originalName: file.name.slice(0, 200),
      mimeType: result.mimeType,
      size: result.size,
    },
  });
  return json(
    { url: result.url, size: result.size, originalSize: result.originalSize, optimized: result.optimized, meshCount: result.meshCount },
    201,
  );
});
