export const MAX_ROWS = 12;
export const MAX_QUBITS = 12;
export const DRAWER_MIN = 3;
export const DRAWER_MAX = 6;

const MODEXP_COPRIME = Object.freeze([2, 4, 7, 8, 11, 13, 14]);

const DESCRIPTORS = [
  ['H', 'single', 1, null],
  ['X', 'single', 1, null],
  ['Y', 'single', 1, null],
  ['Z', 'single', 1, null],
  ['S', 'single', 1, null],
  ['T', 'single', 1, null],
  ['CNOT', 'two', 2, null],
  ['CZ', 'two', 2, null],
  ['SWAP', 'two', 2, null],
  ['grover', 'block', 2, 'marked'],
  ['qft', 'block', 2, null],
  ['modexp15', 'block', 5, 'coprime15'],
].map(([id, kind, minWidth, param]) => Object.freeze({ id, kind, minWidth, param }));

export const PIECES = Object.freeze(new Map(DESCRIPTORS.map((piece) => [piece.id, piece])));

export function pieceOf(id) {
  if (typeof id !== 'string') return null;
  return PIECES.get(id) ?? null;
}

function validMarked(width, param) {
  return Number.isInteger(param) && param >= 0 && param <= 2 ** (width - 1) - 1;
}

export function validParam(piece, width, param) {
  if (piece.param === null) return param === undefined;
  if (piece.param === 'marked') return validMarked(width, param);
  return MODEXP_COPRIME.includes(param);
}

function isDrawerList(ids) {
  return Array.isArray(ids) && ids.length >= DRAWER_MIN && ids.length <= DRAWER_MAX && new Set(ids).size === ids.length;
}

export function drawer(ids) {
  if (!isDrawerList(ids)) return null;
  const pieces = ids.map(pieceOf);
  if (pieces.includes(null)) return null;
  return Object.freeze(pieces);
}
