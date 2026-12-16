import type { CardType } from "../types";
import { CardBadge } from "./CardBadge";
import { FormField } from "./FormField";

interface CardInputProps {
  value: string;
  cardType: CardType;
  error?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  disabled?: boolean;
}

/** Card number input: formatting is done by the form hook; this shows the field and network badge. */
export function CardInput({ value, cardType, error, onChange, onBlur, disabled }: CardInputProps) {
  return (
    <FormField
      id="card-number"
      label="Card number"
      inputMode="numeric"
      autoComplete="cc-number"
      placeholder="1234 5678 9012 3456"
      value={value}
      error={error}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      adornment={<CardBadge type={cardType} />}
      className="field--mono"
    />
  );
}
