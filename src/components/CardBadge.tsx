import type { CardType } from "../types";
import { CARD_LABELS } from "../utils/card";

/** Small text badge for the detected card network. Hidden until a network is detected. */
export function CardBadge({ type }: { type: CardType }) {
  if (type === "unknown") return null;
  return (
    <span className={`badge badge--${type}`} aria-label={`${CARD_LABELS[type]} card detected`}>
      {CARD_LABELS[type]}
    </span>
  );
}
