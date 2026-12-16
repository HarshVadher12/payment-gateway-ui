import type { PaymentFormErrors, PaymentFormValues } from "../types";
import { CARD_LABELS, CARD_LENGTHS, cvvLength, detectCardType, digitsOnly, passesLuhn } from "./card";

export const AMOUNT_LIMITS = { min: 1, max: 1_000_000 };

const NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]*$/;

export function validateHolderName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return "Enter the name on the card";
  if (name.length < 2) return "Name is too short";
  if (name.length > 26) return "Name must be 26 characters or fewer";
  if (!NAME_PATTERN.test(name)) return "Use letters, spaces, dots, hyphens or apostrophes only";
  return undefined;
}

export function validateCardNumber(value: string): string | undefined {
  const digits = digitsOnly(value);
  if (!digits) return "Enter your card number";
  const type = detectCardType(digits);
  if (type === "unknown") return "We accept Visa, Mastercard and Amex";
  if (!CARD_LENGTHS[type].includes(digits.length)) {
    return `${CARD_LABELS[type]} numbers have ${CARD_LENGTHS[type].join(" or ")} digits`;
  }
  if (!passesLuhn(digits)) return "This card number is not valid. Check for typos";
  return undefined;
}

/** Valid through the last day of the expiry month. */
export function validateExpiry(value: string, now: Date = new Date()): string | undefined {
  if (!value) return "Enter the expiry date";
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return "Use the format MM/YY";
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return "Month must be between 01 and 12";
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return "This card has expired";
  }
  if (year > currentYear + 20) return "Expiry year looks too far in the future";
  return undefined;
}

export function validateCvv(value: string, cardNumber: string): string | undefined {
  const type = detectCardType(cardNumber);
  const expected = cvvLength(type);
  if (!value) return "Enter the CVV";
  if (!/^\d+$/.test(value)) return "CVV must contain digits only";
  if (value.length !== expected) {
    return type === "amex"
      ? "Amex CVV is 4 digits (on the front of the card)"
      : "CVV is 3 digits (on the back of the card)";
  }
  return undefined;
}

export function validateAmount(value: string): string | undefined {
  if (!value.trim()) return "Enter an amount";
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return "Enter a valid amount, up to 2 decimals";
  const amount = Number(value);
  if (amount < AMOUNT_LIMITS.min) return `Minimum amount is ${AMOUNT_LIMITS.min}`;
  if (amount > AMOUNT_LIMITS.max) return `Maximum amount is ${AMOUNT_LIMITS.max.toLocaleString("en-IN")}`;
  return undefined;
}

export function validateForm(values: PaymentFormValues, now: Date = new Date()): PaymentFormErrors {
  const errors: PaymentFormErrors = {
    holderName: validateHolderName(values.holderName),
    cardNumber: validateCardNumber(values.cardNumber),
    expiry: validateExpiry(values.expiry, now),
    cvv: validateCvv(values.cvv, values.cardNumber),
    amount: validateAmount(values.amount),
  };
  (Object.keys(errors) as (keyof PaymentFormErrors)[]).forEach((key) => {
    if (!errors[key]) delete errors[key];
  });
  return errors;
}

export const isFormValid = (errors: PaymentFormErrors): boolean => Object.keys(errors).length === 0;
