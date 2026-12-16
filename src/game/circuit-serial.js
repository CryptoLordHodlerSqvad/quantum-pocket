import { MAX_QUBITS, MAX_ROWS } from './circuit-pieces.js';
import { emptyCircuit, place } from './circuit.js';

export const SERIAL_VERSION = 1;
export const MAX_SERIAL_LENGTH = 8192;

const MAX_GATES = MAX_ROWS * MAX_QUBITS;
const TOP_KEYS = ['v', 'qubits', 'gates'];
const GATE_KEYS = ['piece', 'row', 'cols', 'param'];

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

function hasOnlyKeys(value, allowed) {
  return Object.keys(value).every((key) => allowed.includes(key));
}

function isQubits(value) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_QUBITS;
}

function isGateShape(value) {
  return isPlainObject(value) && hasOnlyKeys(value, GATE_KEYS) && Array.isArray(value.cols);
}

function serializeGate(gate) {
  const out = { piece: gate.piece, row: gate.row, cols: gate.cols };
  if (gate.param !== undefined) out.param = gate.param;
  return out;
}

export function serializeCircuit(circuit) {
  return JSON.stringify({ v: SERIAL_VERSION, qubits: circuit.qubits, gates: circuit.gates.map(serializeGate) });
}

function buildCircuit(qubits, gates) {
  let circuit = emptyCircuit(qubits);
  for (const gate of gates) {
    const next = place(circuit, gate);
    if (next === circuit) return null;
    circuit = next;
  }
  return circuit;
}

function circuitFromObject(value) {
  if (!isPlainObject(value) || !hasOnlyKeys(value, TOP_KEYS)) return null;
  if (value.v !== SERIAL_VERSION || !isQubits(value.qubits)) return null;
  if (!Array.isArray(value.gates) || value.gates.length > MAX_GATES) return null;
  if (!value.gates.every(isGateShape)) return null;
  return buildCircuit(value.qubits, value.gates);
}

export function parseCircuit(text) {
  if (typeof text !== 'string' || text.length > MAX_SERIAL_LENGTH) return null;
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  return circuitFromObject(value);
}
