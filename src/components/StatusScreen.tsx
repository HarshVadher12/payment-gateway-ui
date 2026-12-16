import { useEffect, useState } from "react";
import type { PaymentPayload, PaymentResult, PaymentStatus } from "../types";
import { useFocusOnMount } from "../hooks/useFocusOnMount";
import { formatMoney } from "../utils/format";
import { statusMessage, statusTitle } from "../utils/statusCopy";

const SLOW_AFTER_MS = 3000;

interface StatusScreenProps {
  status: Exclude<PaymentStatus, "idle">;
  payload: PaymentPayload;
  result: PaymentResult | null;
  attempt: number;
  maxAttempts: number;
  canRetry: boolean;
  onRetry: () => void;
  onNewPayment: () => void;
}

function StatusIcon({ status }: { status: StatusScreenProps["status"] }) {
  if (status === "processing") return <div className="spinner" aria-hidden="true" />;
  const paths: Record<string, string> = {
    success: "M5 12.5l4.5 4.5L19 7.5",
    failed: "M7 7l10 10M17 7L7 17",
    timeout: "M12 7v5l3.5 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  };
  return (
    <div className="status__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={paths[status]} />
      </svg>
    </div>
  );
}

/** One screen per lifecycle state. Focus moves to the heading whenever the state changes. */
export function StatusScreen(props: StatusScreenProps) {
  // Remount on each status/attempt so focus moves to the new heading.
  return <StatusView key={`${props.status}-${props.attempt}`} {...props} />;
}

function StatusView({ status, payload, result, attempt, maxAttempts, canRetry, onRetry, onNewPayment }: StatusScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const [slow, setSlow] = useState(false);
  const isUnsuccessful = status === "failed" || status === "timeout";
  const isFinal = isUnsuccessful && attempt >= maxAttempts;

  useEffect(() => {
    if (status !== "processing") return;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <div className={`status status--${status}`}>
      <StatusIcon status={status} />
      <h2 ref={headingRef} tabIndex={-1} className="status__title">
        {statusTitle(status, isFinal)}
      </h2>
      <p className="status__amount">{formatMoney(payload.amount, payload.currency)}</p>

      {/* Announced to screen readers without moving focus again. */}
      <div role="status" aria-live="polite" className="status__live">
        {status === "processing" ? (
          <p className="status__text">
            Please don't close or refresh this page.
            {slow && <span className="slow-note"> This is taking longer than usual. Still waiting for the bank…</span>}
          </p>
        ) : (
          <p className="status__text">{statusMessage(result, isFinal)}</p>
        )}
      </div>

      {(isUnsuccessful || attempt > 1) && (
        <p className={`attempt ${isFinal ? "attempt--final" : ""}`}>
          Attempt {attempt} of {maxAttempts}
        </p>
      )}

      <dl className="status__meta">
        <dt>Transaction ID</dt>
        <dd>{payload.transactionId}</dd>
        {result?.kind === "success" && (
          <>
            <dt>Reference</dt>
            <dd>{result.reference}</dd>
          </>
        )}
      </dl>

      {status !== "processing" && (
        <div className="status__actions">
          {isUnsuccessful && (
            <button type="button" className="btn btn--primary" onClick={onRetry} disabled={!canRetry}>
              {canRetry ? `Retry (attempt ${attempt + 1} of ${maxAttempts})` : "No retries left"}
            </button>
          )}
          <button type="button" className={`btn ${status === "success" ? "btn--primary" : "btn--quiet"}`} onClick={onNewPayment}>
            {status === "success" ? "Make another payment" : "Start a new payment"}
          </button>
        </div>
      )}
    </div>
  );
}
