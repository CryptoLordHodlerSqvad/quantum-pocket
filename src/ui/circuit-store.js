import { emptyCircuit } from '../game/circuit.js';
import { parseCircuit, serializeCircuit } from '../game/circuit-serial.js';

function readText(storage, key) {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function loadCircuit(storage, key, qubits) {
  const circuit = parseCircuit(readText(storage, key));
  return circuit !== null && circuit.qubits === qubits ? circuit : emptyCircuit(qubits);
}

export function saveCircuit(storage, key, circuit) {
  try {
    storage?.setItem(key, serializeCircuit(circuit));
  } catch {
    return;
  }
}
