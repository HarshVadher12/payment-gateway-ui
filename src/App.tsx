import { PaymentForm } from "./components/PaymentForm";

export default function App() {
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
      </header>
      <main className="layout">
        <section className="panel" aria-labelledby="pay-title">
          <h2 id="pay-title" className="panel__title">
            Pay by card
          </h2>
          <p className="panel__subtitle">Visa, Mastercard and Amex accepted.</p>
          <PaymentForm onSubmit={(values) => console.info("submit", values.amount)} />
        </section>
      </main>
    </>
  );
}
