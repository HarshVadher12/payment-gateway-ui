import { useCallback, useMemo, useState } from "react";
import type { Currency, PaymentFormField, PaymentFormValues } from "../types";
import { cvvLength, detectCardType, digitsOnly, formatCardNumber, formatExpiry } from "../utils/card";
import { isFormValid, validateForm } from "../utils/validation";

export const EMPTY_FORM: PaymentFormValues = {
  holderName: "",
  cardNumber: "",
  expiry: "",
  cvv: "",
  amount: "",
  currency: "INR",
};

type Touched = Partial<Record<PaymentFormField, boolean>>;

/**
 * Form state for the payment form.
 * Formatting happens as the user types; errors are computed on every change
 * but only shown for a field once the user has left it (blur) or typed enough
 * to complete it, so the user is not shouted at while still typing.
 */
export function usePaymentForm(initial: PaymentFormValues = EMPTY_FORM) {
  const [values, setValues] = useState<PaymentFormValues>(initial);
  const [touched, setTouched] = useState<Touched>({});

  const cardType = detectCardType(values.cardNumber);
  const errors = useMemo(() => validateForm(values), [values]);
  const isValid = isFormValid(errors);

  const setField = useCallback((field: PaymentFormField, raw: string) => {
    setValues((prev) => {
      switch (field) {
        case "cardNumber": {
          const cardNumber = formatCardNumber(raw);
          // Trim the CVV if the card switched from Amex (4) to another network (3).
          const maxCvv = cvvLength(detectCardType(cardNumber));
          return { ...prev, cardNumber, cvv: prev.cvv.slice(0, maxCvv) };
        }
        case "expiry":
          return { ...prev, expiry: formatExpiry(raw, prev.expiry) };
        case "cvv":
          return { ...prev, cvv: digitsOnly(raw).slice(0, cvvLength(detectCardType(prev.cardNumber))) };
        case "amount":
          // Digits with at most one dot and two decimals.
          return { ...prev, amount: raw.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").replace(/^(\d*\.\d{0,2}).*$/, "$1") };
        case "currency":
          return { ...prev, currency: raw as Currency };
        case "holderName":
          return { ...prev, holderName: raw.replace(/\s{2,}/g, " ").slice(0, 26) };
        default:
          return prev;
      }
    });
  }, []);

  const markTouched = useCallback((field: PaymentFormField) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  /** Show a field's error once it was blurred, or as soon as the input looks complete. */
  const visibleError = (field: PaymentFormField): string | undefined => {
    const error = errors[field];
    if (!error) return undefined;
    if (touched[field]) return error;
    const digits = digitsOnly(values.cardNumber);
    const complete: Partial<Record<PaymentFormField, boolean>> = {
      cardNumber: digits.length >= (cardType === "amex" ? 15 : 16) || (digits.length >= 2 && cardType === "unknown"),
      expiry: values.expiry.length === 5,
      cvv: values.cvv.length >= cvvLength(cardType),
    };
    return complete[field] ? error : undefined;
  };

  const touchAll = useCallback(() => {
    setTouched({ holderName: true, cardNumber: true, expiry: true, cvv: true, amount: true, currency: true });
  }, []);

  const reset = useCallback(() => {
    setValues(EMPTY_FORM);
    setTouched({});
  }, []);

  /** Replaces all values at once (used by the demo examples). */
  const fill = useCallback((next: PaymentFormValues) => {
    setValues({ ...next, cardNumber: formatCardNumber(next.cardNumber), expiry: formatExpiry(next.expiry) });
    setTouched({});
  }, []);

  return { values, errors, isValid, cardType, setField, markTouched, visibleError, touchAll, reset, fill };
}
