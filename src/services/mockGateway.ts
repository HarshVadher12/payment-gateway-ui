import type { GatewayResponse, PaymentPayload } from "../types";

/**
 * Mock payment gateway. Simulates a real gateway API without any payment SDK.
 *
 * Outcomes (randomised here, inside the service):
 *   ~60% success, responds after ~2s
 *   ~25% failed with a reason, responds after ~2s
 *   ~15% slow response after 8s (the frontend gives up after 6s = timeout)
 *
 * Idempotency: the gateway remembers successful transaction IDs. If the same
 * transactionId is sent again after it succeeded, it returns the original
 * result instead of charging twice.
 */

export const GATEWAY_TIMINGS = { normalMs: 2000, slowMs: 8000 };

export const FAILURE_REASONS = [
  "Insufficient funds",
  "Card declined by the issuing bank",
  "Transaction limit exceeded",
  "Payment blocked by the issuer for security reasons",
];

/** Lets testers force one outcome; "random" is the real behaviour. */
export type SimulationMode = "random" | "success" | "failed" | "timeout" | "network_error";

export interface GatewayOptions {
  mode?: SimulationMode;
  random?: () => number; // injectable for tests
}

type Outcome = "success" | "failed" | "timeout" | "network_error";

function pickOutcome(mode: SimulationMode, random: () => number): Outcome {
  if (mode !== "random") return mode;
  const roll = random();
  if (roll < 0.6) return "success";
  if (roll < 0.85) return "failed";
  return "timeout";
}

const completed = new Map<string, GatewayResponse>();

/** For tests: forget remembered transactions. */
export function resetGatewayMemory(): void {
  completed.clear();
}

const abortError = () => new DOMException("The payment request was cancelled", "AbortError");

export function processPayment(
  payload: PaymentPayload,
  signal: AbortSignal,
  { mode = "random", random = Math.random }: GatewayOptions = {},
): Promise<GatewayResponse> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError());
      return;
    }

    // Idempotent replay: same transaction ID that already succeeded.
    const previous = completed.get(payload.transactionId);
    if (previous) {
      resolve(previous);
      return;
    }

    const outcome = pickOutcome(mode, random);

    // A browser that is offline cannot reach the gateway at all.
    if (outcome === "network_error" || (typeof navigator !== "undefined" && navigator.onLine === false)) {
      const timer = setTimeout(() => reject(new TypeError("Failed to fetch")), 600);
      signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
      return;
    }

    const delay = outcome === "timeout" ? GATEWAY_TIMINGS.slowMs : GATEWAY_TIMINGS.normalMs;

    const timer = setTimeout(() => {
      if (outcome === "failed") {
        const reason = FAILURE_REASONS[Math.floor(random() * FAILURE_REASONS.length)] ?? FAILURE_REASONS[0];
        resolve({ status: "failed", transactionId: payload.transactionId, reason });
        return;
      }
      // "timeout" also ends in success here, but only after 8s: too late for the frontend.
      const response: GatewayResponse = {
        status: "success",
        transactionId: payload.transactionId,
        reference: `PAY-${payload.transactionId.slice(0, 8).toUpperCase()}-${payload.attempt}`,
      };
      completed.set(payload.transactionId, response);
      resolve(response);
    }, delay);

    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(abortError());
      },
      { once: true },
    );
  });
}
