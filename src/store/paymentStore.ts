import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PaymentPayload, PaymentResult, PaymentStatus, Transaction } from "../types";
import type { SimulationMode } from "../services/mockGateway";
import { lastFour } from "../utils/card";

export const MAX_ATTEMPTS = 3;

interface PaymentState {
  // --- payment lifecycle (not persisted) ---
  status: PaymentStatus;
  /** Payload of the current transaction, kept in memory only so a retry can resend it. */
  currentPayload: PaymentPayload | null;
  attempt: number;
  lastResult: PaymentResult | null;

  // --- history (persisted to localStorage) ---
  transactions: Transaction[];

  // --- shared UI state ---
  selectedTransactionId: string | null;
  simulationMode: SimulationMode;

  // --- actions ---
  beginAttempt: (payload: PaymentPayload) => void;
  completeAttempt: (result: PaymentResult) => void;
  resetPayment: () => void;
  selectTransaction: (id: string | null) => void;
  setSimulationMode: (mode: SimulationMode) => void;
  clearHistory: () => void;
  addSampleTransactions: (samples: Transaction[]) => void;
}

const statusFromResult = (result: PaymentResult): Exclude<PaymentStatus, "idle" | "processing"> => {
  if (result.kind === "success") return "success";
  if (result.kind === "timeout") return "timeout";
  return "failed"; // gateway failure or network error
};

const messageFromResult = (result: PaymentResult): string | undefined => {
  if (result.kind === "failed") return result.reason;
  if (result.kind === "network_error") return result.message;
  if (result.kind === "timeout") return "No response from the payment server within 6 seconds";
  return undefined;
};

export const usePaymentStore = create<PaymentState>()(
  persist(
    (set, get) => ({
      status: "idle",
      currentPayload: null,
      attempt: 0,
      lastResult: null,
      transactions: [],
      selectedTransactionId: null,
      simulationMode: "random",

      beginAttempt: (payload) => {
        const now = new Date().toISOString();
        const existing = get().transactions.find((t) => t.id === payload.transactionId);
        const transactions = existing
          ? // Retry: update the same entry, never add a duplicate.
            get().transactions.map((t) =>
              t.id === payload.transactionId ? { ...t, status: "processing" as const, updatedAt: now } : t,
            )
          : [
              {
                id: payload.transactionId,
                amount: payload.amount,
                currency: payload.currency,
                status: "processing" as const,
                createdAt: now,
                updatedAt: now,
                cardType: payload.card.type,
                cardLast4: lastFour(payload.card.number),
                holderName: payload.card.holderName,
                attempts: [],
              },
              ...get().transactions,
            ];
        set({ status: "processing", currentPayload: payload, attempt: payload.attempt, lastResult: null, transactions });
      },

      completeAttempt: (result) => {
        const { currentPayload, attempt } = get();
        if (!currentPayload) return;
        const now = new Date().toISOString();
        const status = statusFromResult(result);
        const message = messageFromResult(result);
        set({
          status,
          lastResult: result,
          transactions: get().transactions.map((t) =>
            t.id === currentPayload.transactionId
              ? {
                  ...t,
                  status,
                  updatedAt: now,
                  attempts: [...t.attempts, { attempt, status, at: now, message }],
                  reference: result.kind === "success" ? result.reference : t.reference,
                  failureReason: status === "success" ? undefined : message,
                }
              : t,
          ),
        });
      },

      resetPayment: () => set({ status: "idle", currentPayload: null, attempt: 0, lastResult: null }),

      selectTransaction: (id) => set({ selectedTransactionId: id }),

      setSimulationMode: (mode) => set({ simulationMode: mode }),

      clearHistory: () => set({ transactions: [], selectedTransactionId: null }),

      addSampleTransactions: (samples) => set({ transactions: [...get().transactions, ...samples] }),
    }),
    {
      name: "payment-gateway:history",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Only history is saved. Card numbers and CVV are never written to storage.
      partialize: (state) => ({ transactions: state.transactions }),
      // A payment left "processing" means the page closed mid-request: we never got an answer.
      merge: (persisted, current) => {
        const saved = (persisted as Partial<PaymentState> | undefined)?.transactions ?? [];
        const transactions = saved.map((t) =>
          t.status === "processing"
            ? { ...t, status: "failed" as const, failureReason: "Interrupted: the page was closed before the payment finished" }
            : t,
        );
        return { ...current, transactions };
      },
    },
  ),
);
