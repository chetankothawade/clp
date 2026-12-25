/**
 * Creates an in-memory per-service circuit breaker supporting closed, open,
 * and single-probe half-open states.
 *
 * @param {object} [options]
 * @param {number} [options.failureThreshold=3] - Consecutive failures before tripping open.
 * @param {number} [options.openMs=30000] - Cooldown duration in ms before permitting a half-open probe.
 */
export function createCircuitBreaker({ failureThreshold = 3, openMs = 30_000 } = {}) {
  const circuits = new Map();

  const getCircuit = (service) => {
    if (!circuits.has(service)) {
      circuits.set(service, { failures: 0, openedUntil: 0, halfOpenInFlight: false });
    }
    return circuits.get(service);
  };

  const isOpen = (service) => {
    const circuit = getCircuit(service);
    if (circuit.openedUntil === 0) return false;
    if (Date.now() < circuit.openedUntil) return true;
    // Allow only one in-flight probe once the cooldown expires to avoid thundering-herd retries.
    if (circuit.halfOpenInFlight) return true;
    circuit.halfOpenInFlight = true;
    return false;
  };

  const recordResult = (service, ok) => {
    const circuit = getCircuit(service);
    circuit.halfOpenInFlight = false;
    if (ok) {
      circuit.failures = 0;
      circuit.openedUntil = 0;
      return;
    }
    circuit.failures += 1;
    if (circuit.failures >= failureThreshold) {
      circuit.openedUntil = Date.now() + openMs;
    }
  };

  return { isOpen, recordResult };
}
