import type { PaymentResult, PaymentStatus } from "../types";

/** Friendly, user-facing wording for each result. Raw errors never reach the UI. */
export function statusTitle(status: PaymentStatus, isFinal: boolean): string {
  switch (status) {
    case "processing":
      return "Processing your payment";
    case "success":
      return "Payment successful";
    case "failed":
      return isFinal ? "Payment could not be completed" : "Payment failed";
    case "timeout":
      return isFinal ? "Payment could not be completed" : "Payment timed out";
    default:
      return "";
  }
}

export function statusMessage(result: PaymentResult | null, isFinal: boolean): string {
  if (!result) return "";
  if (isFinal && result.kind !== "success") {
    return "We tried 3 times without success. No money has been taken. Please try a different card or contact your bank.";
  }
  switch (result.kind) {
    case "success":
      return "Your payment has been received. A reference number is shown below.";
    case "failed":
      return `Your bank declined the payment: ${result.reason}.`;
    case "network_error":
      return result.message;
    case "timeout":
      return "The payment server didn't respond within 6 seconds, so we stopped waiting. Retrying is safe: it uses the same transaction ID, so you won't be charged twice.";
  }
}
