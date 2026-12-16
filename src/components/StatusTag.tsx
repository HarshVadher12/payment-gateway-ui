import type { TransactionStatus } from "../types";

const LABELS: Record<TransactionStatus, string> = {
  processing: "Processing",
  success: "Success",
  failed: "Failed",
  timeout: "Timed out",
};

export function StatusTag({ status }: { status: TransactionStatus }) {
  return <span className={`status-tag status-tag--${status}`}>{LABELS[status]}</span>;
}
