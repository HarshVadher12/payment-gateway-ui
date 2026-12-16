import { useEffect, useRef } from "react";
import { usePaymentStore } from "../store/paymentStore";
import { CARD_LABELS, maskCardNumber } from "../utils/card";
import { formatDateTime, formatMoney } from "../utils/format";
import { StatusTag } from "./StatusTag";

/**
 * Details of one transaction in a native modal <dialog>: the browser traps focus
 * and closes on Escape. On close, focus returns to the row that opened it.
 */
export function TransactionDetails() {
  const selectedId = usePaymentStore((s) => s.selectedTransactionId);
  const transaction = usePaymentStore((s) => s.transactions.find((t) => t.id === s.selectedTransactionId));
  const selectTransaction = usePaymentStore((s) => s.selectTransaction);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (transaction && !dialog.open) dialog.showModal();
    if (!transaction && dialog.open) dialog.close();
  }, [transaction]);

  const handleClose = () => {
    const id = selectedId;
    selectTransaction(null);
    // Return focus to the history row that opened the dialog.
    if (id) requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-txn-id="${id}"]`)?.focus());
  };

  return (
    <dialog ref={dialogRef} className="dialog" aria-labelledby="details-title" onClose={handleClose}>
      {transaction && (
        <>
          <div className="dialog__head">
            <h2 id="details-title">Transaction details</h2>
            <button type="button" className="icon-btn" aria-label="Close details" onClick={() => dialogRef.current?.close()}>
              ×
            </button>
          </div>
          <div className="dialog__body">
            <dl className="detail-list">
              <dt>Status</dt>
              <dd>
                <StatusTag status={transaction.status} />
              </dd>
              <dt>Amount</dt>
              <dd className="mono">{formatMoney(transaction.amount, transaction.currency)}</dd>
              <dt>Transaction ID</dt>
              <dd className="mono">{transaction.id}</dd>
              {transaction.reference && (
                <>
                  <dt>Reference</dt>
                  <dd className="mono">{transaction.reference}</dd>
                </>
              )}
              <dt>Card</dt>
              <dd>
                {CARD_LABELS[transaction.cardType]} <span className="mono">{maskCardNumber(transaction.cardLast4, transaction.cardType)}</span>
              </dd>
              <dt>Name on card</dt>
              <dd>{transaction.holderName}</dd>
              <dt>Started</dt>
              <dd>{formatDateTime(transaction.createdAt)}</dd>
              <dt>Last updated</dt>
              <dd>{formatDateTime(transaction.updatedAt)}</dd>
              {transaction.failureReason && (
                <>
                  <dt>Reason</dt>
                  <dd>{transaction.failureReason}</dd>
                </>
              )}
            </dl>

            {transaction.attempts.length > 0 && (
              <div>
                <h3 className="section-label">Attempts ({transaction.attempts.length} of 3)</h3>
                <ol className="timeline">
                  {transaction.attempts.map((a) => (
                    <li key={a.attempt}>
                      <span>#{a.attempt}</span>
                      <span>
                        <StatusTag status={a.status} /> {a.message}
                      </span>
                      <span className="timeline__when">{formatDateTime(a.at)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
