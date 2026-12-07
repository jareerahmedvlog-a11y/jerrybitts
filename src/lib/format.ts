import type { OrderStatus } from "./types";

export function formatPKR(amount: number) {
  return `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;
}

export const ORDER_STATUSES: OrderStatus[] = [
  "NEW",
  "ACCEPTED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: "New",
  ACCEPTED: "Accepted",
  PREPARING: "Preparing",
  READY: "Ready",
  OUT_FOR_DELIVERY: "Out for Delivery",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

/** Customer-facing wording. "NEW" deliberately does not claim the restaurant has confirmed. */
export const STATUS_CUSTOMER_LABEL: Record<OrderStatus, string> = {
  NEW: "Received - waiting for the restaurant to accept",
  ACCEPTED: "Accepted by the restaurant",
  PREPARING: "Being prepared",
  READY: "Ready",
  OUT_FOR_DELIVERY: "Out for delivery",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const STATUS_TONE: Record<OrderStatus, string> = {
  NEW: "bg-brand-red text-white",
  ACCEPTED: "bg-brand-blue text-white",
  PREPARING: "bg-amber-500 text-black",
  READY: "bg-emerald-500 text-black",
  OUT_FOR_DELIVERY: "bg-violet-500 text-white",
  COMPLETED: "bg-neutral-700 text-white",
  CANCELLED: "bg-neutral-300 text-neutral-700",
};

/** Normalises Pakistani mobile numbers to +923XXXXXXXXX. Returns null if invalid. */
export function normalizePakistaniMobile(input: string) {
  const digits = input.replace(/[^\d+]/g, "");
  let d = digits.startsWith("+") ? digits.slice(1) : digits;
  if (d.startsWith("0092")) d = d.slice(2);
  if (d.startsWith("92")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (!/^3\d{9}$/.test(d)) return null;
  return `+92${d}`;
}

export function displayPhone(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `+92 ${m[1]} ${m[2]}` : phone;
}

export function whatsappLink(phone: string, text?: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telLink(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function mapsLink(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

const TZ = "Asia/Karachi";

export function formatDateTime(value: string | Date) {
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatTime(value: string | Date) {
  return new Intl.DateTimeFormat("en-PK", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function timeAgo(value: string | Date, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(value).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
