import type { CardType } from "../types";

export const CARD_LABELS: Record<CardType, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "Amex",
  unknown: "Card",
};

/** Accepted card number lengths per network. */
export const CARD_LENGTHS: Record<CardType, number[]> = {
  visa: [13, 16, 19],
  mastercard: [16],
  amex: [15],
  unknown: [16],
};

export const digitsOnly = (value: string): string => value.replace(/\D/g, "");

/**
 * Detects the network from the leading digits (IIN ranges):
 * Visa starts with 4; Mastercard 51–55 or 2221–2720; Amex 34 or 37.
 */
export function detectCardType(cardNumber: string): CardType {
  const digits = digitsOnly(cardNumber);
  if (/^4/.test(digits)) return "visa";
  if (/^3[47]/.test(digits)) return "amex";
  if (/^5[1-5]/.test(digits)) return "mastercard";
  const firstFour = Number(digits.slice(0, 4));
  if (digits.length >= 4 && firstFour >= 2221 && firstFour <= 2720) return "mastercard";
  if (/^2[2-7]/.test(digits) && digits.length < 4) return "mastercard";
  return "unknown";
}

export const maxCardLength = (type: CardType): number => Math.max(...CARD_LENGTHS[type]);

export const cvvLength = (type: CardType): number => (type === "amex" ? 4 : 3);

/** Keeps digits only, caps the length for the card type and adds a space every 4 digits. */
export function formatCardNumber(value: string): string {
  const type = detectCardType(value);
  const digits = digitsOnly(value).slice(0, maxCardLength(type));
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** Luhn checksum, used by real card networks to catch typing mistakes. */
export function passesLuhn(cardNumber: string): boolean {
  const digits = digitsOnly(cardNumber);
  if (!digits) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

/** Turns typed input into MM/YY, adding the slash automatically. */
export function formatExpiry(value: string, previous = ""): string {
  let digits = digitsOnly(value).slice(0, 4);
  // "4" -> "04": a single digit above 1 can only be a month.
  if (digits.length === 1 && Number(digits) > 1) digits = `0${digits}`;
  // Let the user delete the slash with backspace.
  const deleting = value.length < previous.length;
  if (digits.length >= 3 || (digits.length === 2 && !deleting)) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export const lastFour = (cardNumber: string): string => digitsOnly(cardNumber).slice(-4);

/** "•••• •••• •••• 4242" style mask for display. */
export function maskCardNumber(last4: string, type: CardType): string {
  return type === "amex" ? `•••• •••••• •${last4}` : `•••• •••• •••• ${last4}`;
}
