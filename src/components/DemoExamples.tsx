import { useMemo } from "react";
import { getDemoExamples, type DemoExample } from "../utils/demoData";

interface DemoExamplesProps {
  onPick: (example: DemoExample) => void;
  disabled?: boolean;
}

/** One-click examples that fill the form and choose the gateway outcome. */
export function DemoExamples({ onPick, disabled }: DemoExamplesProps) {
  const examples = useMemo(() => getDemoExamples(), []);
  return (
    <div className="demo" role="group" aria-labelledby="demo-title">
      <p id="demo-title" className="demo__title">
        Try an example
      </p>
      <p className="demo__hint">Fills the form with a test card. Then press Pay.</p>
      <div className="demo__list">
        {examples.map((ex) => (
          <button key={ex.id} type="button" className={`demo__btn demo__btn--${ex.id}`} onClick={() => onPick(ex)} disabled={disabled}>
            <span className="demo__label">{ex.label}</span>
            <span className="demo__desc">{ex.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
