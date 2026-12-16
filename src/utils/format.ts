import type { Currency } from "../types";

const LOCALES: Record<Currency, string> = { INR: "en-IN", USD: "en-US" };

export const CURRENCY_SYMBOLS: Record<Currency, string> = { INR: "₹", USD: "$" };

export function formatMoney(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(LOCALES[currency], { style: "currency", currency }).format(amount);
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Short form of a UUID for display, e.g. "3f2a9c1e". */
export const shortId = (id: string): string => id.slice(0, 8);
