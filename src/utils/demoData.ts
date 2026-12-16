import type { PaymentFormValues, Transaction } from "../types";
import type { SimulationMode } from "../services/mockGateway";

/**
 * Demo data so a first-time visitor can try every outcome in one click.
 * Test card numbers only (they pass the Luhn check but are not real cards).
 */

export interface DemoExample {
  id: string;
  label: string;
  description: string;
  mode: SimulationMode;
  values: PaymentFormValues;
}

/** An expiry date a few years ahead, so demo cards never expire. */
export function futureExpiry(now: Date = new Date(), yearsAhead = 3): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const year = String((now.getFullYear() + yearsAhead) % 100).padStart(2, "0");
  return `${month}/${year}`;
}

export function getDemoExamples(now: Date = new Date()): DemoExample[] {
  const expiry = futureExpiry(now);
  return [
    {
      id: "success",
      label: "Successful payment",
      description: "Visa, ₹2,500",
      mode: "success",
      values: { holderName: "Harsh Vadher", cardNumber: "4242 4242 4242 4242", expiry, cvv: "123", amount: "2500", currency: "INR" },
    },
    {
      id: "failed",
      label: "Declined payment",
      description: "Mastercard, $89.99",
      mode: "failed",
      values: { holderName: "Rohan Mehra", cardNumber: "5555 5555 5555 4444", expiry, cvv: "456", amount: "89.99", currency: "USD" },
    },
    {
      id: "timeout",
      label: "Timeout",
      description: "Amex, ₹750",
      mode: "timeout",
      values: { holderName: "Ananya Iyer", cardNumber: "3782 8224 6310 005", expiry, cvv: "1234", amount: "750", currency: "INR" },
    },
    {
      id: "network",
      label: "Network error",
      description: "Visa, $120",
      mode: "network_error",
      values: { holderName: "Priya Sharma", cardNumber: "4242 4242 4242 4242", expiry, cvv: "789", amount: "120", currency: "USD" },
    },
  ];
}

/** Sample history entries (safe card data only), dated over the last few days. */
export function buildSampleTransactions(now: Date = new Date()): Transaction[] {
  const at = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * 3_600_000).toISOString();
  const id = () => crypto.randomUUID();

  const successId = id();
  const retriedId = id();
  return [
    {
      id: successId,
      amount: 2500,
      currency: "INR",
      status: "success",
      createdAt: at(2),
      updatedAt: at(2),
      cardType: "visa",
      cardLast4: "4242",
      holderName: "Harsh Vadher",
      reference: `PAY-${successId.slice(0, 8).toUpperCase()}-1`,
      attempts: [{ attempt: 1, status: "success", at: at(2) }],
    },
    {
      id: retriedId,
      amount: 89.99,
      currency: "USD",
      status: "success",
      createdAt: at(26),
      updatedAt: at(25.9),
      cardType: "mastercard",
      cardLast4: "4444",
      holderName: "Rohan Mehra",
      reference: `PAY-${retriedId.slice(0, 8).toUpperCase()}-2`,
      attempts: [
        { attempt: 1, status: "timeout", at: at(26), message: "No response from the payment server within 6 seconds" },
        { attempt: 2, status: "success", at: at(25.9) },
      ],
    },
    {
      id: id(),
      amount: 750,
      currency: "INR",
      status: "failed",
      createdAt: at(50),
      updatedAt: at(49.9),
      cardType: "amex",
      cardLast4: "0005",
      holderName: "Ananya Iyer",
      failureReason: "Insufficient funds",
      attempts: [
        { attempt: 1, status: "failed", at: at(50), message: "Insufficient funds" },
        { attempt: 2, status: "failed", at: at(49.95), message: "Insufficient funds" },
        { attempt: 3, status: "failed", at: at(49.9), message: "Insufficient funds" },
      ],
    },
  ];
}
