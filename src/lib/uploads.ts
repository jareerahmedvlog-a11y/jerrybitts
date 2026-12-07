import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, resample, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { HttpError } from "./http";
import { storeFile } from "./storage";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_MODEL_BYTES = 40 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

function datedKey(folder: string, hash: string, ext: string) {
  const d = new Date();
  return `${folder}/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${hash}.${ext}`;
}

export async function processImageUpload(file: File) {
  if (file.size > MAX_IMAGE_BYTES) throw new HttpError(413, "Images must be under 10 MB.");
  if (!IMAGE_TYPES.has(file.type)) throw new HttpError(415, "Upload a JPG, PNG, WebP, AVIF or GIF image.");
  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  let width: number | undefined;
  let height: number | undefined;
  try {
    const result = await sharp(input, { failOn: "error" })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    output = result.data;
    width = result.info.width;
    height = result.info.height;
  } catch {
    throw new HttpError(415, "That file could not be read as an image.");
  }
  const hash = createHash("sha256").update(output).digest("hex").slice(0, 20);
  const stored = await storeFile(datedKey("images", hash, "webp"), output, "image/webp");
  return { ...stored, mimeType: "image/webp", size: output.length, width, height };
}

let ioPromise: Promise<NodeIO> | null = null;
function gltfIO() {
  ioPromise ??= (async () => {
    await MeshoptDecoder.ready;
    await MeshoptEncoder.ready;
    return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
      "meshopt.decoder": MeshoptDecoder,
      "meshopt.encoder": MeshoptEncoder,
    });
  })();
  return ioPromise;
}

function isGlb(bytes: Uint8Array) {
  return bytes.length > 20 && bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;
}

/**
 * Accepts .glb, or a self-contained .gltf (all buffers/images embedded as data URIs).
 * The model is parsed to prove it is valid, then optimised; the original is kept if optimisation fails.
 */
export async function processModelUpload(file: File) {
  if (file.size > MAX_MODEL_BYTES) throw new HttpError(413, "3D models must be under 40 MB.");
  const name = file.name.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const io = await gltfIO();

  let doc;
  if (name.endsWith(".glb")) {
    if (!isGlb(bytes)) throw new HttpError(415, "That file is not a valid .glb model.");
    try {
      doc = await io.readBinary(bytes);
    } catch {
      throw new HttpError(415, "The .glb file could not be parsed. Re-export it from your 3D software.");
    }
  } else if (name.endsWith(".gltf")) {
    let json: { asset?: { version?: string }; buffers?: { uri?: string }[]; images?: { uri?: string }[] };
    try {
      json = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new HttpError(415, "That .gltf file is not valid JSON.");
    }
    if (json.asset?.version !== "2.0") throw new HttpError(415, "Only glTF 2.0 models are supported.");
    const external = [...(json.buffers ?? []), ...(json.images ?? [])].some((r) => r.uri && !r.uri.startsWith("data:"));
    if (external) {
      throw new HttpError(
        415,
        "This .gltf references separate files. Export as a single .glb (recommended) or embed all resources.",
      );
    }
    try {
      doc = await io.readJSON({ json: json as never, resources: {} });
    } catch {
      throw new HttpError(415, "The .gltf file could not be parsed.");
    }
  } else {
    throw new HttpError(415, "Upload a .glb or .gltf file.");
  }

  const meshCount = doc.getRoot().listMeshes().length;
  if (meshCount === 0) throw new HttpError(415, "The model does not contain any meshes.");

  let output: Uint8Array;
  let optimized = false;
  try {
    await doc.transform(
      dedup(),
      prune(),
      weld(),
      resample(),
      textureCompress({ encoder: sharp, targetFormat: "webp", resize: [2048, 2048] }),
      meshopt({ encoder: MeshoptEncoder, level: "medium" }),
    );
    output = await io.writeBinary(doc);
    optimized = true;
    // Very small models can grow from compression overhead; keep whichever is smaller.
    if (name.endsWith(".glb") && output.length >= bytes.length) {
      output = bytes;
      optimized = false;
    }
  } catch (e) {
    console.warn("[upload] model optimisation skipped:", e);
    output = name.endsWith(".glb") ? bytes : await io.writeBinary(doc);
  }

  const hash = createHash("sha256").update(output).digest("hex").slice(0, 20);
  const stored = await storeFile(datedKey("models", hash, "glb"), output, "model/gltf-binary");
  return {
    ...stored,
    mimeType: "model/gltf-binary",
    size: output.length,
    originalSize: bytes.length,
    optimized,
    meshCount,
  };
}
