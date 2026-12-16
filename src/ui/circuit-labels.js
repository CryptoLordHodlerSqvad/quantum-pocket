import { gateAt } from '../game/circuit.js';
import { pieceOf } from '../game/circuit-pieces.js';
import { formatList } from '../i18n/format.js';

const MODEXP_MODULUS = 15;

const first = (cols) => cols[0] + 1;
const last = (cols) => cols[cols.length - 1] + 1;

export function pieceName(t, id) {
  return t(`circuit.piece.${id}`);
}

function isControlled(gate) {
  return pieceOf(gate.piece)?.kind === 'two' && gate.piece !== 'SWAP';
}

export function cellContent(t, circuit, row, col) {
  const gate = gateAt(circuit, row, col);
  if (gate === null) return t('circuit.empty');
  const piece = pieceName(t, gate.piece);
  if (!isControlled(gate)) return piece;
  const key = col === gate.cols[0] ? 'circuit.control' : 'circuit.target';
  return t(key, { params: { piece } });
}

export function cellLabel(t, circuit, row, col) {
  const content = cellContent(t, circuit, row, col);
  return t('circuit.cell', { params: { qubit: col + 1, step: row + 1, content } });
}

export function bundleLabel(t, circuit, row, cols) {
  const gates = new Set(cols.map((col) => gateAt(circuit, row, col)).filter((gate) => gate !== null));
  const count = gates.size;
  return t('circuit.bundleCell', {
    params: {
      step: row + 1,
      from: first(cols),
      to: last(cols),
      gates: t('circuit.gates', { params: { count } }),
    },
  });
}

function gateSingleText(t, gate) {
  return t('circuit.listSingle', { params: { piece: pieceName(t, gate.piece), qubit: first(gate.cols) } });
}

function gateControlledText(t, gate) {
  const [control, target] = gate.cols.map((col) => col + 1);
  return t('circuit.listControlled', { params: { piece: pieceName(t, gate.piece), control, target } });
}

function gateSwapText(t, gate) {
  const [a, b] = gate.cols.map((col) => col + 1);
  return t('circuit.listSwap', { params: { piece: pieceName(t, gate.piece), a, b } });
}

function gateBlockText(t, gate) {
  return t('circuit.listBlock', { params: { piece: pieceName(t, gate.piece), from: first(gate.cols), to: last(gate.cols) } });
}

export function gateText(t, gate) {
  const kind = pieceOf(gate.piece)?.kind;
  if (kind === 'single') return gateSingleText(t, gate);
  if (gate.piece === 'SWAP') return gateSwapText(t, gate);
  if (kind === 'two') return gateControlledText(t, gate);
  return gateBlockText(t, gate);
}

function opSingleText(t, op) {
  return t('circuit.listSingle', { params: { piece: op.gate, qubit: op.target + 1 } });
}

function opControlledText(t, op) {
  const control = op.control + 1;
  const target = op.target + 1;
  if (op.gate === 'P') return t('circuit.opPhase', { params: { phi: op.phi, control, target } });
  return t('circuit.opControlled', { params: { gate: op.gate, control, target } });
}

function opSwapText(t, op) {
  return t('circuit.listSwap', { params: { piece: pieceName(t, 'SWAP'), a: op.a + 1, b: op.b + 1 } });
}

function opPermText(t, op) {
  const from = first(op.qubits);
  const to = last(op.qubits);
  if (op.kind === 'mark') return t('circuit.opMark', { params: { param: op.param, from, to } });
  return t('circuit.opModexp', { params: { param: op.param, modulus: MODEXP_MODULUS, from, to } });
}

export function opText(t, op) {
  switch (op.op) {
    case 'gate': return opSingleText(t, op);
    case 'controlled': return opControlledText(t, op);
    case 'swap': return opSwapText(t, op);
    default: return opPermText(t, op);
  }
}

function rowLine(t, lang, circuit, row) {
  const gates = circuit.gates.filter((gate) => gate.row === row).map((gate) => gateText(t, gate));
  return t('circuit.listStep', { params: { step: row + 1, gates: formatList(lang, gates) } });
}

export function listLines(t, lang, circuit) {
  const rows = [...new Set(circuit.gates.map((gate) => gate.row))].sort((a, b) => a - b);
  return rows.map((row) => rowLine(t, lang, circuit, row));
}
