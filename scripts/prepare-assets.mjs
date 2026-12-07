// Builds web-ready brand and food assets from the owner-supplied originals in assets-src/.
// Run with: npm run assets
import sharp from "sharp";
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const src = (f) => path.join(root, "assets-src", f);
const out = (f) => path.join(root, "public", f);

await mkdir(out("brand"), { recursive: true });
await mkdir(out("images/food"), { recursive: true });

// ---------- Logo ----------
// The original is kept byte-for-byte. Derived versions only trim the empty white
// margin and convert the white background to transparency; proportions are untouched.
await copyFile(src("jerry-bites-logo.png"), out("brand/jerry-bites-logo-original.png"));

const trimmed = await sharp(src("jerry-bites-logo.png"))
  .trim({ background: "#ffffff", threshold: 12 })
  .extend({ top: 6, bottom: 6, left: 6, right: 6, background: "#ffffff" })
  .toBuffer();

const { data, info } = await sharp(trimmed).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const rgba = Buffer.from(data);
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
for (let i = 0; i < rgba.length; i += 4) {
  const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
  const raw = Math.max(255 - r, 255 - g, 255 - b) / 255;
  const a = smooth(0.03, 0.42, raw);
  if (a <= 0.001) {
    rgba[i + 3] = 0;
    continue;
  }
  // Un-blend the colour from the white background so edges don't glow white.
  rgba[i] = Math.max(0, Math.min(255, Math.round((r - (1 - a) * 255) / a)));
  rgba[i + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - a) * 255) / a)));
  rgba[i + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - a) * 255) / a)));
  rgba[i + 3] = Math.round(a * 255);
}
const transparent = sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } });
const logoW = info.width * 3;
await transparent
  .clone()
  .resize({ width: logoW, kernel: "lanczos3" })
  .png({ compressionLevel: 9 })
  .toFile(out("brand/jerry-bites-logo.png"));
console.log(`logo: ${info.width}x${info.height} trimmed -> ${logoW}px transparent @3x`);

// White-plate version for dark surfaces (the black fork would disappear on dark backgrounds).
await sharp(trimmed)
  .resize({ width: logoW, kernel: "lanczos3" })
  .png({ compressionLevel: 9 })
  .toFile(out("brand/jerry-bites-logo-plate.png"));

// App icons: full logo centred on white (never cropped).
for (const size of [512, 192, 180]) {
  const inner = Math.round(size * 0.86);
  const logo = await sharp(trimmed).resize({ width: inner, height: inner, fit: "inside", kernel: "lanczos3" }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: "#ffffff" } })
    .composite([{ input: logo, gravity: "center" }])
    .png()
    .toFile(out(`brand/icon-${size}.png`));
}

// ---------- Food photography ----------
const food = [
  { file: "shapater-roll.jpg", name: "shapater-roll", width: 1400 },
  { file: "food-spread.jpg", name: "food-spread", width: 1600 },
  { file: "burger-layers.png", name: "burger-layers", width: 1200 },
  { file: "food-spread.jpg", name: "pizza", width: 900, extract: { left: 250, top: 0, width: 430, height: 350 } },
  { file: "food-spread.jpg", name: "chicken-roll", width: 700, extract: { left: 0, top: 195, width: 330, height: 342 } },
  { file: "food-spread.jpg", name: "burger", width: 600, extract: { left: 540, top: 330, width: 270, height: 207 } },
  { file: "arabic-steak.jpg", name: "arabic-steak", width: 1400 },
];
for (const f of food) {
  let img = sharp(src(f.file));
  if (f.extract) img = img.extract(f.extract);
  const meta = await img.clone().metadata();
  const targetW = Math.min(f.width, f.extract ? f.extract.width * 2 : meta.width);
  await img
    .resize({ width: targetW, kernel: "lanczos3", withoutEnlargement: !f.extract })
    .webp({ quality: 82, effort: 5 })
    .toFile(out(`images/food/${f.name}.webp`));
  console.log(`food: ${f.name}.webp`);
}

// ---------- Open Graph image ----------
const ogBg = await sharp(src("food-spread.jpg"))
  .resize({ width: 1200, height: 630, fit: "cover" })
  .modulate({ brightness: 0.55 })
  .toBuffer();
const plate = await sharp(trimmed).resize({ width: 420, kernel: "lanczos3" }).png().toBuffer();
const plateMeta = await sharp(plate).metadata();
const pad = 36;
const plateBox = await sharp({
  create: {
    width: plateMeta.width + pad * 2,
    height: plateMeta.height + pad * 2,
    channels: 4,
    background: "#ffffff",
  },
})
  .composite([{ input: plate, left: pad, top: pad }])
  .png()
  .toBuffer();
await sharp(ogBg)
  .composite([{ input: plateBox, gravity: "center" }])
  .jpeg({ quality: 84 })
  .toFile(out("og-image.jpg"));
console.log("og-image.jpg");
