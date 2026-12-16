import type { Currency } from "../types";
import { CURRENCY_SYMBOLS } from "../utils/format";

const CURRENCIES: Currency[] = ["INR", "USD"];

interface AmountInputProps {
  amount: string;
  currency: Currency;
  error?: string;
  onAmountChange: (value: string) => void;
  onCurrencyChange: (value: Currency) => void;
  onBlur: () => void;
  disabled?: boolean;
}

/** Amount with a currency selector. Both controls have their own visible label. */
export function AmountInput({ amount, currency, error, onAmountChange, onCurrencyChange, onBlur, disabled }: AmountInputProps) {
  const errorId = "amount-error";
  return (
    <div className={`field field--amount ${error ? "field--error" : ""}`}>
      <div className="amount-row">
        <div className="amount-row__currency">
          <label htmlFor="currency" className="field__label">
            Currency
          </label>
          <select
            id="currency"
            className="field__input field__select"
            value={currency}
            disabled={disabled}
            onChange={(e) => onCurrencyChange(e.target.value as Currency)}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c} ({CURRENCY_SYMBOLS[c]})
              </option>
            ))}
          </select>
        </div>
        <div className="amount-row__value">
          <label htmlFor="amount" className="field__label">
            Amount
          </label>
          <div className="field__control">
            <span className="field__prefix" aria-hidden="true">
              {CURRENCY_SYMBOLS[currency]}
            </span>
            <input
              id="amount"
              className="field__input field__input--prefixed"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              disabled={disabled}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onChange={(e) => onAmountChange(e.target.value)}
              onBlur={onBlur}
            />
          </div>
        </div>
      </div>
      {error && (
        <p id={errorId} className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
