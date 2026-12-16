# Payment Gateway UI (React + TypeScript)


To highlight the sentence i have used **highlighter**

--- Author : **Harsh Vadher**


A card payment checkout built in React with a **simulated payment gateway**. No third-party payment SDK is used. It covers the full payment lifecycle: real-time validation, a live card preview, processing, success, failure, a 6-second timeout, retries with the same transaction ID, and a transaction history saved in the browser.

--- Live app: https://github.com/HarshVadher12/payment-gateway-ui

![Payment form](docs/screenshots/01-form.png)

---

## How to try it

Use any of these test card numbers, any future expiry date and any CVV of the right length:

| Network | Test number | CVV |
|---|---|---|
| Visa | 4242 4242 4242 4242 | 3 digits |
| Mastercard | 5555 5555 5555 4444 | 3 digits |
| Amex | 3782 822463 10005 | 4 digits |

**Fastest way:** use the **Try an example** buttons at the top of the form. Each one fills in a test card and picks the gateway outcome (successful payment, declined payment, timeout or network error); then press Pay. In an empty history panel, **Load sample transactions** adds three example entries so you can explore history and the details view straight away.

By default the gateway picks the outcome at random (about 60% success, 25% failed, 15% timeout). To force an outcome for your own typed details, use the **Gateway simulation (test mode)** dropdown under the form: *Always succeed*, *Always fail*, *Always time out* or *Network error*.

## Features

| Requirement | How it is done |
|---|---|
| Real-time validation | Each field is validated on every change. An error appears once the field loses focus, or as soon as the input is complete (for example a full card number that fails the checksum), so users are not interrupted mid-typing. The Pay button stays disabled until every field is valid. |
| Card number formatting | Digits only, a space every 4 digits, length capped per network (Visa 16, Mastercard 16, Amex 15). |
| Card type badge | Detected from the leading digits: Visa `4`, Mastercard `51–55` and `2221–2720`, Amex `34`/`37`. |
| Expiry | `MM/YY` with the slash added automatically. Past months are rejected; a card is valid until the end of its expiry month. |
| CVV | 3 digits, or 4 for Amex. The field limits its length and the hint text changes with the card type. |
| Amount and currency | INR and USD, up to 2 decimals, between 1 and 10,00,000. The Pay button shows the formatted amount. |
| Card number check | Luhn checksum, the same check real card networks use, to catch typos. |
| Live card preview | Updates as the user types; colour changes with the detected network. |
| Lifecycle | `idle → processing → success / failed / timeout`, each with its own screen. Processing lasts about 2 seconds. |
| Mock gateway | `src/services/mockGateway.ts`: `processPayment(payload, signal)` returns a Promise and randomises the outcome inside the service, using `setTimeout` for network delay. Slow responses arrive after 8 seconds. |
| Timeout | `src/services/paymentClient.ts` cancels the request with an `AbortController` after 6 seconds and reports a timeout. |
| Retry | Failed or timed-out payments can be retried up to 3 attempts in total. The screen shows "Attempt 2 of 3". After the third attempt, retry is disabled and a final message is shown. |
| Idempotency | `crypto.randomUUID()` creates the transaction ID before the first attempt. Every retry sends the same ID, so history has one entry per payment. The mock gateway also remembers successful IDs and replays the original result instead of charging twice. |
| History | ID, amount, status and timestamp for each payment, newest first, saved in `localStorage` so it survives a refresh. Clicking a row opens its details, including every attempt. |

## Real-world payment UX handled

- **No double submission.** The Pay button is disabled while processing, the form is replaced by the status screen, and an in-flight guard in `usePayment` ignores a second click, Enter key or double tap. A test double-clicks the button and confirms only one payment is created.
- **Slow networks.** After 3 seconds of processing, the screen says the bank is taking longer than usual. The browser also warns before the page is closed or refreshed during processing.
- **Offline.** A banner appears when the browser goes offline. Network errors are handled separately from gateway failures and shown with a friendly message; raw error objects never reach the UI.
- **Interrupted payments.** If the page is closed while a payment is processing, that history entry is marked as interrupted on the next visit instead of staying "processing" forever.
- **Card data safety.** Only the last 4 digits, card network and cardholder name are saved in history. The full card number and CVV are kept in memory only for the current payment's retries and are never written to `localStorage`. The CVV field is masked.

## Accessibility and responsiveness

- Every input has a visible label. Errors and hints are linked to their inputs with `aria-describedby`, and invalid fields have `aria-invalid`.
- **Focus management:** when the lifecycle changes, focus moves to the new status heading, so keyboard and screen reader users never lose their place. Starting a new payment puts focus back on the first form field. The details dialog is a native `<dialog>` (focus is trapped, Escape closes it), and closing it returns focus to the history row that opened it.
- Status text is announced through an `aria-live` region.
- Tested at **375px** (mobile, single column) and **1280px** (desktop, form and history side by side). Animations are switched off for users who prefer reduced motion.

## Tech stack and decisions

| Choice | Why |
|---|---|
| React 18 + TypeScript + Vite | Fast builds; TypeScript types for every payment data structure, with no `any`. |
| **Zustand** for global state | The global state is small: the lifecycle, the current attempt, history and a little shared UI state. Zustand handles it with one small store, no providers or boilerplate, and its `persist` middleware saves history to `localStorage` with a `partialize` option that keeps card data out. Redux Toolkit would work too, but it would add actions, reducers and a provider for the same result. |
| Local `useState` for form values | Form values only matter to the form until submit, as the brief allows. |
| Native `<dialog>` | Built-in focus trapping and Escape handling without a library. |
| Vitest | Unit tests for utilities, the gateway, the timeout logic and the store. |
| Plain CSS | No UI library; IBM Plex Sans for text and IBM Plex Mono for card digits (self-hosted). |

## Project structure

```
src/
├── components/        UI only, one responsibility each
│   ├── PaymentPanel.tsx      switches between the form and status screens
│   ├── PaymentForm.tsx       the form layout
│   ├── CardInput.tsx         card number field + network badge
│   ├── CardBadge.tsx
│   ├── CardPreview.tsx       live card
│   ├── AmountInput.tsx       amount + currency selector
│   ├── FormField.tsx         label + input + error, wired with aria-describedby
│   ├── StatusScreen.tsx      processing / success / failed / timeout screens
│   ├── StatusTag.tsx
│   ├── TransactionHistory.tsx
│   ├── TransactionDetails.tsx
│   ├── DemoExamples.tsx      one-click example payments
│   └── SimulationControl.tsx test-mode outcome selector
├── hooks/
│   ├── usePaymentForm.ts     field values, formatting, validation, touched state
│   ├── usePayment.ts         payment flow: transaction ID, attempts, retry, double-submit guard
│   ├── useFocusOnMount.ts
│   └── useOnlineStatus.ts
├── services/
│   ├── mockGateway.ts        simulated gateway (payload + AbortSignal → Promise)
│   └── paymentClient.ts      6s AbortController timeout, error normalisation
├── store/
│   └── paymentStore.ts       Zustand store: lifecycle, history (persisted), UI state
├── types/index.ts            PaymentPayload, Transaction, PaymentStatus, CardType, …
└── utils/
    ├── card.ts               detection, formatting, Luhn, masking
    ├── validation.ts         one validator per field
    ├── format.ts             money and date formatting
    ├── demoData.ts           example payments and sample history (test cards only)
    └── statusCopy.ts         user-facing messages for each result
```

No business logic sits in JSX: validation, formatting, the payment flow and the API call live in `utils/`, `hooks/` and `services/`.

### Payment flow

The diagram below is written in [Mermaid](https://mermaid.js.org/) and is drawn automatically by GitHub.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Processing: Pay (new transaction ID, attempt 1)
    Processing --> Success: gateway success (~2s)
    Processing --> Failed: gateway failure (~2s) or network error
    Processing --> Timeout: no response within 6s (aborted)
    Failed --> Processing: Retry (same ID, attempt + 1, max 3)
    Timeout --> Processing: Retry (same ID, attempt + 1, max 3)
    Success --> Idle: Make another payment
    Failed --> Idle: Start a new payment
    Timeout --> Idle: Start a new payment
```

## Setup

Requires Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 36 unit tests
npm run build      # type-check and production build into dist/
```

## Deployment

The app is frontend-only (the gateway is simulated in the browser), so it deploys as a static site. Build command `npm install && npm run build`, publish directory `dist`. No environment variables are needed.

## Assumptions

- **Card number spacing:** the brief asks for a space every 4 digits, so Amex numbers are also grouped in 4s (`3782 8224 6310 005`) rather than Amex's printed 4-6-5 style.
- **Network errors use the Failed state.** The brief lists five lifecycle states, so a network error is shown as *Failed* with its own message, and it can be retried like any failure.
- **Timeout outcome:** when the frontend aborts at 6 seconds, the mock gateway cancels that attempt. With a real gateway, a timeout means the result is unknown, so a production version would check the transaction status by ID before retrying. The idempotent transaction ID is what makes a retry safe in that case.
- **Retry sends the same card details.** To use a different card, the user starts a new payment, which creates a new transaction ID.
- **"Processing" in history:** a payment shows as processing while its request is in flight. It is not one of the five lifecycle states for the screen; it only appears in the history list.
- **History is per browser,** because it is stored in `localStorage`.

## Screenshots

| Processing | Failed, with retry | Final failure after 3 attempts |
|---|---|---|
| ![Processing](docs/screenshots/02-processing.png) | ![Failed](docs/screenshots/03-failed-retry.png) | ![Final failure](docs/screenshots/04-final-failure.png) |

| Timeout | Validation errors | Transaction details |
|---|---|---|
| ![Timeout](docs/screenshots/05-timeout.png) | ![Validation](docs/screenshots/06-validation.png) | ![Details](docs/screenshots/07-details.png) |

| Mobile (375px) form | Mobile success | Example buttons on mobile |
|---|---|---|
| ![Mobile form](docs/screenshots/08-mobile-form.png) | ![Mobile success](docs/screenshots/09-mobile-success.png) | ![Examples](docs/screenshots/11-demo-mobile.png) |

## Status

All required sections are complete: payment form, card handling, card preview, lifecycle, gateway simulation, retry, history, idempotency, error handling, responsiveness and accessibility.
