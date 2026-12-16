import { usePaymentStore } from "../store/paymentStore";
import { buildSampleTransactions } from "../utils/demoData";
import { formatDateTime, formatMoney, shortId } from "../utils/format";
import { StatusTag } from "./StatusTag";

/** List of past transactions (newest first). Each row opens its details. */
export function TransactionHistory() {
  const transactions = usePaymentStore((s) => s.transactions);
  const selectTransaction = usePaymentStore((s) => s.selectTransaction);
  const clearHistory = usePaymentStore((s) => s.clearHistory);
  const addSamples = usePaymentStore((s) => s.addSampleTransactions);
  const busy = usePaymentStore((s) => s.status === "processing");

  const handleClear = () => {
    if (window.confirm("Delete all saved transactions from this device? This can't be undone.")) clearHistory();
  };

  return (
    <section className="panel" aria-labelledby="history-title">
      <div className="history__head">
        <h2 id="history-title" className="panel__title">
          Transaction history
        </h2>
        <span className="history__count">{transactions.length} saved on this device</span>
      </div>

      {transactions.length === 0 ? (
        <div className="history__empty">
          <p>No transactions yet. Completed payments will appear here.</p>
          <button type="button" className="btn btn--quiet history__sample" onClick={() => addSamples(buildSampleTransactions())}>
            Load sample transactions
          </button>
        </div>
      ) : (
        <ul className="history__list">
          {transactions.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className="history__item"
                data-txn-id={t.id}
                onClick={() => selectTransaction(t.id)}
                aria-label={`${formatMoney(t.amount, t.currency)}, ${t.status}, ${formatDateTime(t.createdAt)}. View details`}
              >
                <span className="history__amount">{formatMoney(t.amount, t.currency)}</span>
                <StatusTag status={t.status} />
                <span className="history__sub">
                  <span className="history__id">#{shortId(t.id)}</span>
                  <span>{formatDateTime(t.updatedAt)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {transactions.length > 0 && (
        <button type="button" className="btn btn--quiet history__clear" onClick={handleClear} disabled={busy}>
          Clear history
        </button>
      )}
    </section>
  );
}
