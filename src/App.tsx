import { PaymentPanel } from "./components/PaymentPanel";
import { TransactionDetails } from "./components/TransactionDetails";
import { TransactionHistory } from "./components/TransactionHistory";
import { useOnlineStatus } from "./hooks/useOnlineStatus";

export default function App() {
  const online = useOnlineStatus();

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2.5" y="5" width="15" height="10" rx="1.5" />
              <path d="M2.5 8.5h15" />
            </svg>
          </span>
          <h1>Checkout</h1>
        </div>
        <span className="test-pill">Test mode: no real money</span>
      </header>
      {!online && (
        <p className="offline" role="alert">
          You're offline. Payments can't be sent until your connection is back.
        </p>
      )}
      <main className="layout">
        <PaymentPanel />
        <TransactionHistory />
      </main>
      <TransactionDetails />
    </>
  );
}
