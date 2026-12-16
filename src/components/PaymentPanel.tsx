import { useState } from "react";
import { usePayment } from "../hooks/usePayment";
import { usePaymentStore } from "../store/paymentStore";
import { PaymentForm } from "./PaymentForm";
import { SimulationControl } from "./SimulationControl";
import { StatusScreen } from "./StatusScreen";

/** Shows the form when idle, and the status screen for every other lifecycle state. */
export function PaymentPanel() {
  const { status, attempt, maxAttempts, canRetry, pay, retry } = usePayment();
  const payload = usePaymentStore((s) => s.currentPayload);
  const result = usePaymentStore((s) => s.lastResult);
  const resetPayment = usePaymentStore((s) => s.resetPayment);
  // After the first payment, returning to the form moves focus to its first field.
  const [returning, setReturning] = useState(false);

  const startNew = () => {
    resetPayment();
    setReturning(true);
  };

  return (
    <section className="panel" aria-labelledby={status === "idle" ? "pay-title" : undefined} aria-label={status === "idle" ? undefined : "Payment status"}>
      {status === "idle" || !payload ? (
        <>
          <h2 id="pay-title" className="panel__title">
            Pay by card
          </h2>
          <p className="panel__subtitle">Visa, Mastercard and Amex accepted.</p>
          <PaymentForm onSubmit={pay} autoFocus={returning} />
          <SimulationControl />
        </>
      ) : (
        <StatusScreen
          status={status}
          payload={payload}
          result={result}
          attempt={attempt}
          maxAttempts={maxAttempts}
          canRetry={canRetry}
          onRetry={retry}
          onNewPayment={startNew}
        />
      )}
    </section>
  );
}
