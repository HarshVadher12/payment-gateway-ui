import { useEffect, useRef, type FormEvent } from "react";
import type { PaymentFormValues } from "../types";
import { usePaymentForm } from "../hooks/usePaymentForm";
import { usePaymentStore } from "../store/paymentStore";
import type { DemoExample } from "../utils/demoData";
import { DemoExamples } from "./DemoExamples";
import { cvvLength } from "../utils/card";
import { formatMoney } from "../utils/format";
import { AmountInput } from "./AmountInput";
import { CardInput } from "./CardInput";
import { CardPreview } from "./CardPreview";
import { FormField } from "./FormField";

interface PaymentFormProps {
  onSubmit: (values: PaymentFormValues) => void;
  /** True while a payment is in flight: blocks double submission. */
  busy?: boolean;
  /** Moves focus to the first field when the form is shown again. */
  autoFocus?: boolean;
}

export function PaymentForm({ onSubmit, busy = false, autoFocus = false }: PaymentFormProps) {
  const form = usePaymentForm();
  const { values, cardType, isValid } = form;
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const payButtonRef = useRef<HTMLButtonElement>(null);
  const setSimulationMode = usePaymentStore((s) => s.setSimulationMode);

  useEffect(() => {
    if (autoFocus) firstFieldRef.current?.focus();
  }, [autoFocus]);

  /** Fill the form with an example, pick its outcome, and move focus to Pay. */
  const handleExample = (example: DemoExample) => {
    form.fill(example.values);
    setSimulationMode(example.mode);
    requestAnimationFrame(() => payButtonRef.current?.focus());
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid || busy) {
      form.touchAll();
      return;
    }
    onSubmit(values);
  };

  const amountNumber = Number(values.amount);
  const payLabel =
    values.amount && !Number.isNaN(amountNumber) && amountNumber > 0
      ? `Pay ${formatMoney(amountNumber, values.currency)}`
      : "Pay";

  return (
    <form className="payment-form" onSubmit={handleSubmit} noValidate aria-label="Card payment">
      <DemoExamples onPick={handleExample} disabled={busy} />
      <CardPreview cardNumber={values.cardNumber} holderName={values.holderName} expiry={values.expiry} cardType={cardType} />

      <div className="payment-form__fields">
        <FormField
          ref={firstFieldRef}
          id="holder-name"
          label="Name on card"
          autoComplete="cc-name"
          placeholder="As printed on the card"
          value={values.holderName}
          error={form.visibleError("holderName")}
          disabled={busy}
          onChange={(e) => form.setField("holderName", e.target.value)}
          onBlur={() => form.markTouched("holderName")}
        />

        <CardInput
          value={values.cardNumber}
          cardType={cardType}
          error={form.visibleError("cardNumber")}
          disabled={busy}
          onChange={(v) => form.setField("cardNumber", v)}
          onBlur={() => form.markTouched("cardNumber")}
        />

        <div className="field-row">
          <FormField
            id="expiry"
            label="Expiry (MM/YY)"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            value={values.expiry}
            error={form.visibleError("expiry")}
            disabled={busy}
            onChange={(e) => form.setField("expiry", e.target.value)}
            onBlur={() => form.markTouched("expiry")}
            className="field--mono"
          />
          <FormField
            id="cvv"
            label="CVV"
            type="password"
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder={cardType === "amex" ? "4 digits" : "3 digits"}
            hint={cardType === "amex" ? "4 digits, front of card" : "3 digits, back of card"}
            maxLength={cvvLength(cardType)}
            value={values.cvv}
            error={form.visibleError("cvv")}
            disabled={busy}
            onChange={(e) => form.setField("cvv", e.target.value)}
            onBlur={() => form.markTouched("cvv")}
            className="field--mono"
          />
        </div>

        <AmountInput
          amount={values.amount}
          currency={values.currency}
          error={form.visibleError("amount")}
          disabled={busy}
          onAmountChange={(v) => form.setField("amount", v)}
          onCurrencyChange={(v) => form.setField("currency", v)}
          onBlur={() => form.markTouched("amount")}
        />

        <button
          ref={payButtonRef}
          type="submit"
          className="btn btn--pay"
          disabled={!isValid || busy}
          aria-describedby={!isValid ? "pay-note" : undefined}
        >
          {busy ? "Processing…" : payLabel}
        </button>
        {!isValid && (
          <p className="payment-form__note" id="pay-note">
            Fill in all fields correctly to continue.
          </p>
        )}
      </div>
    </form>
  );
}
