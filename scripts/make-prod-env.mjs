import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

function parseEnv(text) {
  return Object.fromEntries(
    text
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      }),
  );
}

const neon = parseEnv(readFileSync(".env.neon", "utf8"));
const direct = neon.DATABASE_URL_UNPOOLED || neon.DATABASE_URL;
const auth = randomBytes(48).toString("base64url");
const adminPass = "Jb-" + randomBytes(12).toString("base64url");
const adminEmail = "owner@jerrybites.local";

const lines = [
  "# Production Neon claim env — do not commit",
  `DATABASE_URL="${neon.DATABASE_URL}"`,
  `DIRECT_URL="${direct}"`,
  `AUTH_SECRET="${auth}"`,
  `ADMIN_EMAIL="${adminEmail}"`,
  `ADMIN_PASSWORD="${adminPass}"`,
  `UPLOAD_DIR="./storage/uploads"`,
  `NEXT_PUBLIC_SITE_URL="https://jerrybitts.vercel.app"`,
];

writeFileSync(".env.production.local", lines.join("\n") + "\n");
writeFileSync(
  ".deploy-admin.txt",
  [
    "# Local-only deploy credentials — gitignored. Do not share publicly.",
    `ADMIN_EMAIL=${adminEmail}`,
    `ADMIN_PASSWORD=${adminPass}`,
    `SITE_URL=https://jerrybitts.vercel.app`,
    `ADMIN_URL=https://jerrybitts.vercel.app/admin/login`,
  ].join("\n") + "\n",
);

console.log("Wrote .env.production.local and .deploy-admin.txt");
