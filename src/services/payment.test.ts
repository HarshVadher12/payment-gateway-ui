import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PaymentPayload } from "../types";
import { processPayment, resetGatewayMemory } from "./mockGateway";
import { sendPayment } from "./paymentClient";

const payload: PaymentPayload = {
  transactionId: "11111111-2222-3333-4444-555555555555",
  attempt: 1,
  amount: 100,
  currency: "INR",
  card: { number: "4242424242424242", holderName: "Test", expiry: "12/29", cvv: "123", type: "visa" },
};

beforeEach(() => {
  vi.useFakeTimers();
  resetGatewayMemory();
});
afterEach(() => vi.useRealTimers());

describe("mock gateway outcome split", () => {
  it.each([
    [0.1, "success"],
    [0.59, "success"],
    [0.6, "failed"],
    [0.84, "failed"],
    [0.85, "timeout"],
    [0.99, "timeout"],
  ])("roll %s -> %s", async (roll, expected) => {
    const result = sendPayment({ ...payload, transactionId: `t-${roll}` }, {
      gateway: (p, s) => processPayment(p, s, { random: () => roll }),
    });
    await vi.advanceTimersByTimeAsync(6000);
    expect((await result).kind).toBe(expected);
  });
});

describe("sendPayment", () => {
  it("resolves success after about 2 seconds", async () => {
    const result = sendPayment(payload, { mode: "success" });
    await vi.advanceTimersByTimeAsync(1999);
    let settled = false;
    result.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await result).kind).toBe("success");
  });

  it("returns the failure reason from the gateway", async () => {
    const result = sendPayment(payload, { mode: "failed" });
    await vi.advanceTimersByTimeAsync(2000);
    const r = await result;
    expect(r.kind).toBe("failed");
    if (r.kind === "failed") expect(r.reason.length).toBeGreaterThan(0);
  });

  it("aborts a slow gateway after 6 seconds and reports a timeout", async () => {
    const result = sendPayment(payload, { mode: "timeout" });
    await vi.advanceTimersByTimeAsync(6000);
    expect(await result).toEqual({ kind: "timeout" });
  });

  it("reports network errors separately from gateway failures", async () => {
    const result = sendPayment(payload, { mode: "network_error" });
    await vi.advanceTimersByTimeAsync(1000);
    const r = await result;
    expect(r.kind).toBe("network_error");
    if (r.kind === "network_error") expect(r.message).not.toMatch(/fetch|TypeError/);
  });

  it("replays the original success for the same transaction ID (no double charge)", async () => {
    const first = sendPayment(payload, { mode: "success" });
    await vi.advanceTimersByTimeAsync(2000);
    const r1 = await first;
    const second = sendPayment({ ...payload, attempt: 2 }, { mode: "failed" });
    await vi.advanceTimersByTimeAsync(2000);
    expect(await second).toEqual(r1);
  });
});
