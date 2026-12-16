import type { GatewayResponse, PaymentPayload, PaymentResult } from "../types";
import { processPayment, type SimulationMode } from "./mockGateway";

export const PAYMENT_TIMEOUT_MS = 6000;

type Gateway = (payload: PaymentPayload, signal: AbortSignal) => Promise<GatewayResponse>;

interface PayOptions {
  timeoutMs?: number;
  /** Cancels the request from outside, e.g. when the page unmounts. */
  signal?: AbortSignal;
  mode?: SimulationMode;
  /** Injectable for tests; defaults to the mock gateway. */
  gateway?: Gateway;
}

/**
 * Sends one payment attempt and turns every possible ending into a PaymentResult:
 *  - gateway success / gateway failure (an API answer),
 *  - timeout (we cancel with AbortController after 6s),
 *  - network error (the request itself failed: offline, DNS, crash).
 * Raw errors are never returned to the UI.
 */
export async function sendPayment(payload: PaymentPayload, options: PayOptions = {}): Promise<PaymentResult> {
  const { timeoutMs = PAYMENT_TIMEOUT_MS, signal, mode = "random" } = options;
  const gateway: Gateway = options.gateway ?? ((p, s) => processPayment(p, s, { mode }));

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onOuterAbort = () => controller.abort();
  signal?.addEventListener("abort", onOuterAbort, { once: true });

  try {
    const response = await gateway(payload, controller.signal);
    if (response.status === "success") return { kind: "success", reference: response.reference };
    return { kind: "failed", reason: response.reason };
  } catch (error) {
    if (timedOut) return { kind: "timeout" };
    if (controller.signal.aborted) return { kind: "network_error", message: "The payment was cancelled." };
    if (import.meta.env?.DEV) console.warn("Payment request failed", error);
    return {
      kind: "network_error",
      message: "We couldn't reach the payment server. Check your internet connection and try again.",
    };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onOuterAbort);
  }
}
