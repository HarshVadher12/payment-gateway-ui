// Shared types for the whole payment flow.

export type CardType = "visa" | "mastercard" | "amex" | "unknown";

export type Currency = "INR" | "USD";

/** Lifecycle of the current payment. */
export type PaymentStatus = "idle" | "processing" | "success" | "failed" | "timeout";

/** Final status stored in history ("processing" is shown while a request is in flight). */
export type TransactionStatus = Exclude<PaymentStatus, "idle">;

/** What the frontend sends to the gateway. Full card data never leaves this object. */
export interface PaymentPayload {
  transactionId: string;
  attempt: number;
  amount: number;
  currency: Currency;
  card: {
    number: string; // digits only
    holderName: string;
    expiry: string; // MM/YY
    cvv: string;
    type: CardType;
  };
}

/** Response shapes the (mock) gateway can return. */
export type GatewayResponse =
  | { status: "success"; transactionId: string; reference: string }
  | { status: "failed"; transactionId: string; reason: string };

/** Normalised result the UI works with, after timeout and error handling. */
export type PaymentResult =
  | { kind: "success"; reference: string }
  | { kind: "failed"; reason: string }
  | { kind: "timeout" }
  | { kind: "network_error"; message: string };

export interface AttemptRecord {
  attempt: number;
  status: TransactionStatus;
  at: string; // ISO timestamp
  message?: string;
}

/** One entry in the transaction history. Only safe card details are kept. */
export interface Transaction {
  id: string;
  amount: number;
  currency: Currency;
  status: TransactionStatus;
  createdAt: string;
  updatedAt: string;
  cardType: CardType;
  cardLast4: string;
  holderName: string;
  attempts: AttemptRecord[];
  reference?: string;
  failureReason?: string;
}

/** Raw form values as the user types them. */
export interface PaymentFormValues {
  holderName: string;
  cardNumber: string; // formatted, with spaces
  expiry: string; // MM/YY
  cvv: string;
  amount: string;
  currency: Currency;
}

export type PaymentFormField = keyof PaymentFormValues;

export type PaymentFormErrors = Partial<Record<PaymentFormField, string>>;
