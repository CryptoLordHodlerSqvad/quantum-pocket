import { pieceOf } from './circuit-pieces.js';

const SINGLE = Object.freeze(['H', 'X', 'Y', 'Z', 'S', 'T']);
const CLOSED_DEPTHS = Object.freeze(['explorer', 'enthusiast']);
const CLOSED = Object.freeze({ closed: true });

function freezeOps(ops) {
  return Object.freeze(ops.map((op) => Object.freeze(op)));
}

function gateOp(gate, target) {
  return { op: 'gate', gate, target };
}

function controlledOp(gate, control, target) {
  return { op: 'controlled', gate, control, target };
}

function markOps(qubits, marked) {
  return [{ op: 'perm', kind: 'mark', qubits: Object.freeze([...qubits]), param: marked }];
}

function qftOps(qubits) {
  const m = qubits.length;
  const ops = [];
  for (let k = m - 1; k >= 0; k -= 1) {
    ops.push(gateOp('H', qubits[k]));
    for (let l = k - 1; l >= 0; l -= 1) {
      ops.push({ ...controlledOp('P', qubits[l], qubits[k]), phi: Math.PI / 2 ** (k - l) });
    }
  }
  for (let k = 0; k < Math.floor(m / 2); k += 1) {
    ops.push({ op: 'swap', a: qubits[k], b: qubits[m - 1 - k] });
  }
  return ops;
}

function groverOps(qubits, marked) {
  const hAll = qubits.slice(0, -1).map((qubit) => gateOp('H', qubit));
  return [...markOps(qubits, marked), ...hAll, ...markOps(qubits, 0), ...hAll];
}

/** Expands one placed gate into the plain ops the engine runs (see circuit-compile.js). */
export function expandGate(gate) {
  const { piece, cols } = gate;
  if (SINGLE.includes(piece)) return freezeOps([gateOp(piece, cols[0])]);
  switch (piece) {
    case 'CNOT':
      return freezeOps([controlledOp('X', cols[0], cols[1])]);
    case 'CZ':
      return freezeOps([controlledOp('Z', cols[0], cols[1])]);
    case 'SWAP':
      return freezeOps([{ op: 'swap', a: cols[0], b: cols[1] }]);
    case 'qft':
      return freezeOps(qftOps(cols));
    case 'grover':
      return freezeOps(groverOps(cols, gate.param));
    case 'modexp15':
      return freezeOps([{ op: 'perm', kind: 'modexp15', qubits: Object.freeze([...cols]), param: gate.param }]);
    default:
      throw new RangeError(`no expansion for piece ${piece}`);
  }
}

/** What a block piece shows at a depth: closed, or its ops read-only for the researcher. Null otherwise. */
export function blockView(gate, depth) {
  if (pieceOf(gate.piece)?.kind !== 'block') return null;
  if (CLOSED_DEPTHS.includes(depth)) return CLOSED;
  if (depth === 'researcher') {
    return Object.freeze({ closed: false, readOnly: true, ops: expandGate(gate) });
  }
  return null;
}
