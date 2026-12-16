import { beforeEach, describe, expect, it } from "vitest";
import type { PaymentPayload } from "../types";
import { usePaymentStore } from "./paymentStore";

const payload: PaymentPayload = {
  transactionId: "abc-123",
  attempt: 1,
  amount: 500,
  currency: "USD",
  card: { number: "4242424242424242", holderName: "Test User", expiry: "12/29", cvv: "123", type: "visa" },
};

beforeEach(() => {
  usePaymentStore.setState({ status: "idle", currentPayload: null, attempt: 0, lastResult: null, transactions: [] });
});

describe("payment store", () => {
  it("moves through the lifecycle states", () => {
    const s = usePaymentStore.getState();
    s.beginAttempt(payload);
    expect(usePaymentStore.getState().status).toBe("processing");
    usePaymentStore.getState().completeAttempt({ kind: "success", reference: "PAY-1" });
    expect(usePaymentStore.getState().status).toBe("success");
    usePaymentStore.getState().resetPayment();
    expect(usePaymentStore.getState().status).toBe("idle");
  });

  it("keeps one history entry per transaction ID across retries", () => {
    const s = usePaymentStore.getState();
    s.beginAttempt(payload);
    usePaymentStore.getState().completeAttempt({ kind: "failed", reason: "Insufficient funds" });
    usePaymentStore.getState().beginAttempt({ ...payload, attempt: 2 });
    usePaymentStore.getState().completeAttempt({ kind: "timeout" });
    usePaymentStore.getState().beginAttempt({ ...payload, attempt: 3 });
    usePaymentStore.getState().completeAttempt({ kind: "success", reference: "PAY-3" });

    const { transactions } = usePaymentStore.getState();
    expect(transactions).toHaveLength(1);
    expect(transactions[0].status).toBe("success");
    expect(transactions[0].attempts.map((a) => a.status)).toEqual(["failed", "timeout", "success"]);
    expect(transactions[0].failureReason).toBeUndefined();
  });

  it("stores only the last 4 digits of the card", () => {
    usePaymentStore.getState().beginAttempt(payload);
    const [t] = usePaymentStore.getState().transactions;
    expect(t.cardLast4).toBe("4242");
    expect(JSON.stringify(t)).not.toContain("4242424242424242");
    expect(JSON.stringify(t)).not.toContain("cvv");
  });

  it("maps network errors to the Failed state with a friendly message", () => {
    usePaymentStore.getState().beginAttempt(payload);
    usePaymentStore.getState().completeAttempt({ kind: "network_error", message: "We couldn't reach the payment server." });
    const state = usePaymentStore.getState();
    expect(state.status).toBe("failed");
    expect(state.transactions[0].failureReason).toBe("We couldn't reach the payment server.");
  });
});
