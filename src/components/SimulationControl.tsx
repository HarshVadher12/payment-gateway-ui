import type { SimulationMode } from "../services/mockGateway";
import { usePaymentStore } from "../store/paymentStore";

const OPTIONS: { value: SimulationMode; label: string }[] = [
  { value: "random", label: "Random (60% success, 25% failed, 15% timeout)" },
  { value: "success", label: "Always succeed" },
  { value: "failed", label: "Always fail" },
  { value: "timeout", label: "Always time out" },
  { value: "network_error", label: "Network error" },
];

/** Test-mode control so reviewers can reach every outcome without waiting for luck. */
export function SimulationControl() {
  const mode = usePaymentStore((s) => s.simulationMode);
  const setMode = usePaymentStore((s) => s.setSimulationMode);
  const busy = usePaymentStore((s) => s.status === "processing");

  return (
    <div className="sim">
      <label htmlFor="sim-mode" className="field__label">
        Gateway simulation (test mode)
      </label>
      <select
        id="sim-mode"
        className="field__input field__select"
        value={mode}
        disabled={busy}
        aria-describedby="sim-hint"
        onChange={(e) => setMode(e.target.value as SimulationMode)}
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <p id="sim-hint" className="sim__hint">
        Test card: 4242 4242 4242 4242, any future expiry, any 3-digit CVV.
      </p>
    </div>
  );
}
