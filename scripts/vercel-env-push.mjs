import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const env = Object.fromEntries(
  readFileSync(".env.production.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);

const keys = ["DATABASE_URL", "DIRECT_URL", "AUTH_SECRET", "ADMIN_EMAIL", "ADMIN_PASSWORD", "NEXT_PUBLIC_SITE_URL", "UPLOAD_DIR"];
const targets = ["production", "preview", "development"];

for (const key of keys) {
  const value = env[key];
  if (!value) {
    console.error(`Missing ${key}`);
    process.exit(1);
  }
  for (const target of targets) {
    const r = spawnSync("vercel", ["env", "add", key, target, "--yes", "--force"], {
      input: value + "\n",
      encoding: "utf8",
      shell: true,
    });
    const out = `${r.stdout || ""}${r.stderr || ""}`;
    console.log(`${key} → ${target}: ${r.status === 0 ? "ok" : "fail"}`);
    if (r.status !== 0) console.log(out.slice(-400));
  }
}
