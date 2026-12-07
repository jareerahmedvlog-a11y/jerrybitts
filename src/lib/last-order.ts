/** Browser-only helpers so a customer can reopen their last order after a reload. */

export const LAST_ORDER_KEY = "jb_last_order";

export type LastOrderMemory = {
  token: string;
  orderNumber: string;
  savedAt: number;
};

const MAX_AGE_MS = 60 * 24 * 60 * 60_000; // 60 days

export function rememberLastOrder(token: string, orderNumber: string) {
  if (typeof window === "undefined") return;
  try {
    const payload: LastOrderMemory = { token, orderNumber, savedAt: Date.now() };
    localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(payload));
  } catch {
    // private browsing / full storage
  }
}

export function readLastOrder(): LastOrderMemory | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LastOrderMemory;
    if (!parsed?.token || !parsed?.orderNumber || !parsed?.savedAt) return null;
    if (Date.now() - parsed.savedAt > MAX_AGE_MS) {
      localStorage.removeItem(LAST_ORDER_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
