import { MAX_QUBITS, MAX_ROWS, pieceOf, validParam } from './circuit-pieces.js';

function isIndex(value, max) {
  return Number.isInteger(value) && value >= 0 && value < max;
}

function validCols(qubits, cols) {
  return Array.isArray(cols)
    && cols.every((col) => isIndex(col, qubits))
    && new Set(cols).size === cols.length;
}

function validShape(piece, cols) {
  if (piece.kind !== 'block') return cols.length === piece.minWidth;
  return cols.length >= piece.minWidth && cols.every((col, i) => col === cols[0] + i);
}

function makeGate(piece, row, cols, param) {
  const gate = { piece, row, cols: Object.freeze([...cols]) };
  if (param !== undefined) gate.param = param;
  return Object.freeze(gate);
}

function byPosition(a, b) {
  return a.row - b.row || a.cols[0] - b.cols[0];
}

function withGates(circuit, gates) {
  return Object.freeze({ qubits: circuit.qubits, gates: Object.freeze([...gates].sort(byPosition)) });
}

export function emptyCircuit(qubits) {
  if (!Number.isInteger(qubits) || qubits < 1 || qubits > MAX_QUBITS) {
    throw new RangeError(`qubits must be an integer 1..${MAX_QUBITS}`);
  }
  return withGates({ qubits }, []);
}

export function gateCells(gate) {
  return Object.freeze(gate.cols.map((col) => Object.freeze([gate.row, col])));
}

export function isValidGate(circuit, gate) {
  if (typeof gate !== 'object' || gate === null || Array.isArray(gate)) return false;
  const piece = pieceOf(gate.piece);
  return piece !== null
    && isIndex(gate.row, MAX_ROWS)
    && validCols(circuit.qubits, gate.cols)
    && validShape(piece, gate.cols)
    && validParam(piece, gate.cols.length, gate.param);
}

export function gateAt(circuit, row, col) {
  return circuit.gates.find((gate) => gate.row === row && gate.cols.includes(col)) ?? null;
}

export function place(circuit, gate) {
  if (!isValidGate(circuit, gate)) return circuit;
  if (gateCells(gate).some(([row, col]) => gateAt(circuit, row, col) !== null)) return circuit;
  return withGates(circuit, [...circuit.gates, makeGate(gate.piece, gate.row, gate.cols, gate.param)]);
}

export function remove(circuit, row, col) {
  const target = gateAt(circuit, row, col);
  if (target === null) return circuit;
  return withGates(circuit, circuit.gates.filter((gate) => gate !== target));
}

export function move(circuit, row, col, toRow, toCol) {
  const gate = gateAt(circuit, row, col);
  if (gate === null) return circuit;
  const base = withGates(circuit, circuit.gates.filter((other) => other !== gate));
  const shifted = gate.cols.map((c) => c + toCol - col);
  const next = place(base, { piece: gate.piece, row: toRow, cols: shifted, param: gate.param });
  return next === base ? circuit : next;
}

export function freeColumns(circuit, row) {
  const taken = new Set(circuit.gates.filter((gate) => gate.row === row).flatMap((gate) => gate.cols));
  return Object.freeze(Array.from({ length: circuit.qubits }, (_, col) => col).filter((col) => !taken.has(col)));
}

export function autoTarget(circuit, row, control) {
  const others = freeColumns(circuit, row).filter((col) => col !== control);
  return others.length === 1 ? others[0] : null;
}
