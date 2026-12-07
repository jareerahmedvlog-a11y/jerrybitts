import { z } from "zod";
import { normalizePakistaniMobile } from "./format";
import { MAX_LINE_QUANTITY, MAX_LINES } from "./pricing";

// Zod 4 only treats an object key as omittable when its schema is explicitly
// `.optional()`, so every helper below marks itself optional before transforming.
const money = z.coerce.number().int("Use whole rupees.").min(0, "Cannot be negative.").max(1_000_000, "Too large.");
const optionalMoney = z
  .union([z.literal(""), z.null(), money])
  .optional()
  .transform((v) => (v === "" || v == null ? null : v));
const optionalText = (max: number) =>
  z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (typeof v === "string" ? v.trim() : ""))
    .refine((v) => v.length <= max, `Keep this under ${max} characters.`)
    .transform((v) => (v.length ? v : null));
const optionalDate = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v) => (v ? new Date(v) : null))
  .refine((d) => d === null || !Number.isNaN(d.getTime()), "Invalid date.");
const mediaUrl = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v) => (typeof v === "string" && v.trim() ? v.trim() : null))
  .refine(
    (v) => v === null || v.startsWith("/") || /^https:\/\//.test(v),
    "Must be an uploaded file path or an https URL.",
  );
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes.")
  .max(80);
const builtinModel = z.enum(["NONE", "BURGER", "ROLL", "PIZZA", "TIKKA"]);

// ---------- Customer ordering ----------

export const selectionLineSchema = z.object({
  key: z.string().max(120),
  kind: z.enum(["product", "deal"]),
  id: z.string().min(1).max(40),
  optionId: z.string().max(40).nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(MAX_LINE_QUANTITY),
});

export const quoteSchema = z.object({
  lines: z.array(selectionLineSchema).max(MAX_LINES),
  fulfillment: z.enum(["DELIVERY", "TAKEAWAY"]).nullable().optional(),
});

export const orderSchema = z
  .object({
    lines: z.array(selectionLineSchema).min(1, "Your selection is empty.").max(MAX_LINES),
    customerName: z.string().trim().min(2, "Please enter your name.").max(60, "Name is too long."),
    phone: z
      .string()
      .trim()
      .transform((v, ctx) => {
        const n = normalizePakistaniMobile(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: "Enter a valid Pakistani mobile number, e.g. 0300 1234567." });
          return z.NEVER;
        }
        return n;
      }),
    branchId: z.string().min(1, "Please choose a branch.").max(40),
    fulfillment: z.enum(["DELIVERY", "TAKEAWAY"], { error: "Choose delivery or takeaway." }),
    address: optionalText(300),
    instructions: optionalText(500),
    idempotencyKey: z.string().min(16).max(80),
    expectedTotal: z.coerce.number().int().optional(),
    website: z.string().max(0).optional(), // honeypot - real customers never fill this
  })
  .superRefine((v, ctx) => {
    if (v.fulfillment === "DELIVERY" && (!v.address || v.address.length < 8)) {
      ctx.addIssue({ code: "custom", path: ["address"], message: "Please enter your full delivery address." });
    }
  });

function normalizeOrderNumber(raw: string): string | null {
  // Never invent "JB-" from a bare phone number — only accept real order-code shapes.
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  let m = cleaned.match(/^JB-?(\d{6})-?(\d{1,6})$/);
  if (m) return `JB-${m[1]}-${m[2].padStart(4, "0")}`;
  // Allow "261207-0001" (hyphen required) without the JB prefix.
  m = cleaned.match(/^(\d{6})-(\d{1,6})$/);
  if (m) return `JB-${m[1]}-${m[2].padStart(4, "0")}`;
  return null;
}

/** Find an order again with the order number OR the mobile used at checkout. */
export const orderLookupSchema = z
  .object({
    query: z
      .string()
      .trim()
      .min(3, "Enter your order number or mobile number.")
      .max(40, "That looks too long."),
  })
  .transform((v, ctx) => {
    const raw = v.query.replace(/\s+/g, " ").trim();
    // Prefer phone when the input is a valid mobile — phones like 0300… were
    // previously misread as fake order numbers (JB-0300…).
    const phone = normalizePakistaniMobile(raw);
    const orderNumber = phone ? null : normalizeOrderNumber(raw);
    if (!orderNumber && !phone) {
      ctx.addIssue({
        code: "custom",
        path: ["query"],
        message: "Enter an order number (e.g. JB-261207-0001) or a Pakistani mobile number.",
      });
      return z.NEVER;
    }
    return { query: raw, orderNumber, phone };
  });

// ---------- Admin ----------

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(3).max(120),
  password: z.string().min(1).max(200),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: slug.optional(),
  tagline: optionalText(120),
  description: optionalText(400),
  builtinModel: builtinModel.default("NONE"),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  active: z.boolean().default(true),
});

const optionSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Option name is required.").max(80),
  description: optionalText(200),
  price: money,
  active: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required.").max(80),
    slug: slug.optional(),
    description: optionalText(600),
    categoryId: z.string().min(1, "Choose a category."),
    price: optionalMoney,
    promoPrice: optionalMoney,
    promoActive: z.boolean().default(false),
    promoLabel: optionalText(60),
    promoStartsAt: optionalDate,
    promoEndsAt: optionalDate,
    badge: optionalText(40),
    dealNote: optionalText(240),
    ingredients: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
    imageUrl: mediaUrl,
    modelUrl: mediaUrl,
    model3dEnabled: z.boolean().default(true),
    animationEnabled: z.boolean().default(true),
    builtinModel: builtinModel.default("NONE"),
    available: z.boolean().default(true),
    active: z.boolean().default(true),
    featured: z.boolean().default(false),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
    adminNote: optionalText(1000),
    options: z.array(optionSchema).max(12).default([]),
  })
  .superRefine((v, ctx) => {
    if (v.promoActive && v.promoPrice == null) {
      ctx.addIssue({ code: "custom", path: ["promoPrice"], message: "Enter the promotional price or turn the promotion off." });
    }
    if (v.promoActive && v.price == null) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "A promotion needs a regular price to compare against." });
    }
    if (v.promoStartsAt && v.promoEndsAt && v.promoEndsAt < v.promoStartsAt) {
      ctx.addIssue({ code: "custom", path: ["promoEndsAt"], message: "End date must be after the start date." });
    }
  });

export const dealSchema = z
  .object({
    type: z.enum(["BUNDLE", "BOGO"]),
    title: z.string().trim().min(2, "Title is required.").max(100),
    slug: slug.optional(),
    description: optionalText(400),
    badge: optionalText(40),
    price: optionalMoney,
    imageUrl: mediaUrl,
    categoryId: z
      .union([z.string(), z.null()])
      .optional()
      .transform((v) => (v ? v : null)),
    buyQuantity: z.coerce.number().int().min(1).max(10).default(1),
    freeQuantity: z.coerce.number().int().min(1).max(10).default(1),
    startsAt: optionalDate,
    endsAt: optionalDate,
    active: z.boolean().default(true),
    featured: z.boolean().default(false),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
    adminNote: optionalText(1000),
    items: z
      .array(z.object({ productId: z.string().min(1), quantity: z.coerce.number().int().min(1).max(20) }))
      .min(1, "Add at least one product."),
  })
  .superRefine((v, ctx) => {
    if (v.type === "BUNDLE" && v.price == null) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "Bundle deals need a price." });
    }
    if (v.type === "BOGO" && v.items.length !== 1) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "Buy One Get One deals apply to exactly one product." });
    }
    const ids = new Set<string>();
    for (const item of v.items) {
      if (ids.has(item.productId)) {
        ctx.addIssue({ code: "custom", path: ["items"], message: "Each product can only be listed once." });
        break;
      }
      ids.add(item.productId);
    }
    if (v.startsAt && v.endsAt && v.endsAt < v.startsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "End date must be after the start date." });
    }
  });

export const branchSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slug.optional(),
  address: z.string().trim().min(5, "Address is required.").max(300),
  area: optionalText(80),
  city: z.string().trim().min(2).max(60).default("Karachi"),
  phone: optionalText(30),
  whatsapp: optionalText(30),
  hours: optionalText(200),
  hoursVerified: z.boolean().default(false),
  mapUrl: mediaUrl,
  active: z.boolean().default(true),
  acceptingOrders: z.boolean().default(true),
  deliveryAvailable: z.boolean().default(true),
  takeawayAvailable: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  adminNote: optionalText(1000),
});

const httpsUrl = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v) => (typeof v === "string" && v.trim() ? v.trim() : null))
  .refine((v) => v === null || /^https?:\/\//.test(v), "Enter a full link starting with https://");

export const settingsSchema = z.object({
  siteName: z.string().trim().min(2).max(60),
  tagline: z.string().trim().min(2).max(80),
  logoUrl: z.string().trim().min(1).max(300),
  heroHeading: z.string().trim().min(2).max(140),
  heroDescription: z.string().trim().min(2).max(400),
  contactPhone: optionalText(30),
  whatsappNumber: optionalText(30),
  email: optionalText(120),
  facebookUrl: httpsUrl,
  instagramUrl: httpsUrl,
  tiktokUrl: httpsUrl,
  youtubeUrl: httpsUrl,
  promoBannerActive: z.boolean(),
  promoBannerText: optionalText(160),
  promoBannerLink: optionalText(300),
  mode3dEnabled: z.boolean(),
  modeNormalEnabled: z.boolean(),
  footerText: optionalText(300),
  operatingHours: optionalText(200),
  acceptingOrders: z.boolean(),
  deliveryEnabled: z.boolean(),
  takeawayEnabled: z.boolean(),
  deliveryFee: money,
  freeDeliveryMinimum: optionalMoney,
  minimumOrderAmount: money,
  deliveryNote: optionalText(240),
  orderSoundEnabled: z.boolean(),
  whatsappNotifyEnabled: z.boolean(),
  whatsappNotifyNumber: optionalText(30),
  burgerProductId: z.union([z.string(), z.null()]).optional().transform((v) => (v ? v : null)),
  rollProductId: z.union([z.string(), z.null()]).optional().transform((v) => (v ? v : null)),
});

export const orderStatusSchema = z.object({
  status: z.enum(["NEW", "ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"]),
  note: optionalText(300),
  branchId: z.string().optional(),
});

export const accountSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().toLowerCase().min(3).max(120),
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .union([z.literal(""), z.string().min(10, "Use at least 10 characters.").max(200)])
      .optional(),
  });

export const newAdminSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().min(3).max(120),
  password: z.string().min(10, "Use at least 10 characters.").max(200),
  role: z.enum(["OWNER", "STAFF"]).default("STAFF"),
});
