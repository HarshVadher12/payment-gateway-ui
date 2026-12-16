import { useCallback, useEffect, useRef } from "react";
import type { PaymentFormValues, PaymentPayload } from "../types";
import { sendPayment } from "../services/paymentClient";
import { MAX_ATTEMPTS, usePaymentStore } from "../store/paymentStore";
import { detectCardType, digitsOnly } from "../utils/card";

function buildPayload(values: PaymentFormValues, transactionId: string, attempt: number): PaymentPayload {
  return {
    transactionId,
    attempt,
    amount: Number(values.amount),
    currency: values.currency,
    card: {
      number: digitsOnly(values.cardNumber),
      holderName: values.holderName.trim(),
      expiry: values.expiry,
      cvv: values.cvv,
      type: detectCardType(values.cardNumber),
    },
  };
}

/**
 * Runs the payment flow: one transaction ID per payment, up to 3 attempts,
 * and a hard guard against double submission.
 */
export function usePayment() {
  const status = usePaymentStore((s) => s.status);
  const attempt = usePaymentStore((s) => s.attempt);
  const currentPayload = usePaymentStore((s) => s.currentPayload);
  const inFlight = useRef(false);
  const unmountController = useRef<AbortController | null>(null);

  // Cancel an in-flight request if the app unmounts. Created inside the effect
  // so React StrictMode's mount/unmount/mount check gets a fresh controller.
  useEffect(() => {
    const controller = new AbortController();
    unmountController.current = controller;
    return () => controller.abort();
  }, []);

  // Warn before leaving the page while a payment is being processed.
  useEffect(() => {
    if (status !== "processing") return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  const run = useCallback(async (payload: PaymentPayload) => {
    // Guard: a second click, Enter key or fast double tap cannot start another request.
    if (inFlight.current) return;
    inFlight.current = true;
    const store = usePaymentStore.getState();
    store.beginAttempt(payload);
    try {
      const result = await sendPayment(payload, {
        signal: unmountController.current?.signal,
        mode: store.simulationMode,
      });
      usePaymentStore.getState().completeAttempt(result);
    } finally {
      inFlight.current = false;
    }
  }, []);

  /** First attempt: the transaction ID is created here, before anything is sent. */
  const pay = useCallback(
    (values: PaymentFormValues) => {
      if (usePaymentStore.getState().status === "processing") return;
      return run(buildPayload(values, crypto.randomUUID(), 1));
    },
    [run],
  );

  /** Retry: same transaction ID and details, next attempt number. */
  const retry = useCallback(() => {
    const { currentPayload: payload, attempt: current, status: now } = usePaymentStore.getState();
    if (!payload || now === "processing" || now === "success" || current >= MAX_ATTEMPTS) return;
    return run({ ...payload, attempt: current + 1 });
  }, [run]);

  const canRetry = (status === "failed" || status === "timeout") && attempt < MAX_ATTEMPTS && currentPayload !== null;

  return { status, attempt, maxAttempts: MAX_ATTEMPTS, canRetry, pay, retry };
}
