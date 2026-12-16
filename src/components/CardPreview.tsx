import type { CardType } from "../types";
import { CARD_LABELS, digitsOnly, maxCardLength } from "../utils/card";

interface CardPreviewProps {
  cardNumber: string;
  holderName: string;
  expiry: string;
  cardType: CardType;
}

/** Shows typed digits and fills the rest with placeholders, keeping the 4-digit grouping. */
function previewNumber(cardNumber: string, type: CardType): string {
  const digits = digitsOnly(cardNumber);
  const length = Math.max(type === "amex" ? 15 : 16, Math.min(digits.length, maxCardLength(type)));
  const filled = digits.padEnd(length, "•");
  return filled.replace(/(.{4})(?=.)/g, "$1 ");
}

/** Live, decorative card preview. Screen readers get the form fields instead. */
export function CardPreview({ cardNumber, holderName, expiry, cardType }: CardPreviewProps) {
  return (
    <div className={`card-preview card-preview--${cardType}`} aria-hidden="true">
      <div className="card-preview__top">
        <span className="card-preview__chip" />
        <span className="card-preview__network">{cardType === "unknown" ? "" : CARD_LABELS[cardType]}</span>
      </div>
      <div className="card-preview__number">{previewNumber(cardNumber, cardType)}</div>
      <div className="card-preview__bottom">
        <div>
          <span className="card-preview__caption">Card holder</span>
          <span className="card-preview__value">{holderName.trim() || "YOUR NAME"}</span>
        </div>
        <div className="card-preview__expiry">
          <span className="card-preview__caption">Valid thru</span>
          <span className="card-preview__value">{expiry || "MM/YY"}</span>
        </div>
      </div>
    </div>
  );
}
