import { normalizePakistaniMobile } from "../src/lib/format.ts";

function normalizeOrderNumber(raw) {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  let m = cleaned.match(/^JB-?(\d{6})-?(\d{1,6})$/);
  if (m) return `JB-${m[1]}-${m[2].padStart(4, "0")}`;
  m = cleaned.match(/^(\d{6})-(\d{1,6})$/);
  if (m) return `JB-${m[1]}-${m[2].padStart(4, "0")}`;
  return null;
}

function classify(raw) {
  const phone = normalizePakistaniMobile(raw);
  const orderNumber = phone ? null : normalizeOrderNumber(raw);
  return { raw, phone, orderNumber };
}

for (const q of ["03001234567", "0335 8193709", "+92 300 1234567", "JB-261207-0001", "261207-0001", "JB2612070001"]) {
  console.log(classify(q));
}
