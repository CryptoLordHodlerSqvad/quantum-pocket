import { H, X, Y, Z, phase } from '../engine/complex.js';
import { applyPermutation, applySwap } from '../engine/gates.js';
import { applyControlled, applyGate } from '../engine/statevector.js';
import { expandGate } from './circuit-blocks.js';

const FIXED = Object.freeze({ H, X, Y, Z, S: phase(Math.PI / 2), T: phase(Math.PI / 4) });
const MODULUS = 15;
const VALUE_BITS = 4;

function matrixOf(op) {
  if (op.gate === 'P') return phase(op.phi);
  if (!Object.hasOwn(FIXED, op.gate)) throw new RangeError(`unknown gate ${op.gate}`);
  return FIXED[op.gate];
}

function readBits(index, qubits) {
  return qubits.reduce((acc, q, bit) => acc | (((index >> q) & 1) << bit), 0);
}

function writeBits(index, qubits, value) {
  return qubits.reduce((acc, q, bit) => (acc & ~(1 << q)) | (((value >> bit) & 1) << q), index);
}

function powModulus(base, exponent) {
  let result = 1;
  for (let k = 0; k < exponent; k += 1) result = (result * base) % MODULUS;
  return result;
}

function markPermutation(qubits, marked) {
  const inputs = qubits.slice(0, -1);
  const ancillaBit = 1 << qubits[qubits.length - 1];
  return (i) => (readBits(i, inputs) === marked ? i ^ ancillaBit : i);
}

function modexpPermutation(qubits, base) {
  const split = qubits.length - VALUE_BITS;
  const exponent = qubits.slice(0, split);
  const value = qubits.slice(split);
  return (i) => {
    const y = readBits(i, value);
    if (y >= MODULUS) return i;
    return writeBits(i, value, (y * powModulus(base, readBits(i, exponent))) % MODULUS);
  };
}

function permutationOf(op) {
  if (op.kind === 'mark') return markPermutation(op.qubits, op.param);
  if (op.kind === 'modexp15') return modexpPermutation(op.qubits, op.param);
  throw new RangeError(`unknown perm ${op.kind}`);
}

function applyOp(state, op) {
  switch (op.op) {
    case 'gate':
      return applyGate(state, matrixOf(op), op.target);
    case 'controlled':
      return applyControlled(state, matrixOf(op), op.control, op.target);
    case 'swap':
      return applySwap(state, op.a, op.b);
    case 'perm':
      return applyPermutation(state, permutationOf(op));
    default:
      throw new RangeError(`unknown op ${op.op}`);
  }
}

/** Flat list of engine ops for a circuit, in the order its gates are stored. */
export function compile(circuit) {
  return Object.freeze(circuit.gates.flatMap((gate) => expandGate(gate)));
}

/** Applies each op to the state in order and returns the same state. */
export function runOps(state, ops) {
  ops.forEach((op) => applyOp(state, op));
  return state;
}
