import { canRedo, canUndo, commit, redo, startHistory, undo } from './circuit-history.js';
import { autoTarget, gateAt, move, place, remove } from './circuit.js';
import { pieceOf } from './circuit-pieces.js';
import { columnGroups, openBundle } from './circuit-view.js';

const IDLE = Object.freeze({ hand: null, pending: null, selected: null, moving: null });

function update(state, patch) {
  return Object.freeze({ ...state, ...patch });
}

function cell(row, col) {
  return Object.freeze({ row, col });
}

function invalid(state) {
  return update(state, { effect: 'invalid' });
}

export function startEditor(circuit, params = {}) {
  return Object.freeze({
    history: startHistory(circuit),
    params: Object.freeze({ ...params }),
    ...IDLE,
    bundle: null,
    effect: null,
  });
}

export function circuitOf(state) {
  return state.history.present;
}

function commitTo(state, next, patch) {
  return update(state, { history: commit(state.history, next), ...patch });
}

function placeGate(state, gate) {
  const circuit = circuitOf(state);
  const next = place(circuit, gate);
  if (next === circuit) return invalid(state);
  return commitTo(state, next, { pending: null, effect: 'placed' });
}

function blockCols(col, qubits) {
  return Array.from({ length: qubits - col }, (_, i) => col + i);
}

function tapTwoQubit(state, id, row, col) {
  const target = autoTarget(circuitOf(state), row, col);
  if (target === null) return update(state, { pending: Object.freeze({ piece: id, row, control: col }) });
  return placeGate(state, { piece: id, row, cols: [col, target] });
}

function tapHandCell(state, row, col) {
  const circuit = circuitOf(state);
  if (gateAt(circuit, row, col) !== null) return invalid(state);
  const piece = pieceOf(state.hand);
  if (piece.kind === 'two') return tapTwoQubit(state, piece.id, row, col);
  const cols = piece.kind === 'single' ? [col] : blockCols(col, circuit.qubits);
  return placeGate(state, { piece: piece.id, row, cols, param: state.params[piece.id] });
}

function tapPendingCell(state, row, col) {
  const { pending } = state;
  if (row !== pending.row || col === pending.control) return invalid(state);
  return placeGate(state, { piece: pending.piece, row, cols: [pending.control, col] });
}

function tapMoveTarget(state, row, col) {
  const circuit = circuitOf(state);
  const { moving } = state;
  const next = move(circuit, moving.row, moving.col, row, col);
  if (next === circuit) return invalid(state);
  return commitTo(state, next, { moving: null, effect: 'moved' });
}

function selectedGate(state) {
  return state.selected === null ? null : gateAt(circuitOf(state), state.selected.row, state.selected.col);
}

function tapSelect(state, row, col) {
  const gate = gateAt(circuitOf(state), row, col);
  if (gate === null || selectedGate(state) === gate) return update(state, { selected: null });
  return update(state, { selected: cell(row, col) });
}

export function tapPiece(state, id) {
  const hand = id === state.hand ? null : id;
  return update(state, { ...IDLE, hand, effect: null });
}

export function tapCell(state, row, col) {
  const base = update(state, { effect: null });
  if (state.moving !== null) return tapMoveTarget(base, row, col);
  if (state.pending !== null) return tapPendingCell(base, row, col);
  if (state.hand !== null) return tapHandCell(base, row, col);
  return tapSelect(base, row, col);
}

export function tapRemove(state) {
  if (state.selected === null) return state;
  const { row, col } = state.selected;
  return commitTo(state, remove(circuitOf(state), row, col), { selected: null, effect: 'removed' });
}

export function tapMove(state) {
  if (state.selected === null) return state;
  return update(state, { moving: state.selected, selected: null, effect: null });
}

export function tapUndo(state) {
  if (!canUndo(state.history)) return state;
  return update(state, { ...IDLE, history: undo(state.history), effect: 'undone' });
}

export function tapRedo(state) {
  if (!canRedo(state.history)) return state;
  return update(state, { ...IDLE, history: redo(state.history), effect: 'redone' });
}

export function tapBundle(state, index) {
  const bundle = openBundle(columnGroups(circuitOf(state).qubits), state.bundle, index);
  return bundle === state.bundle ? state : update(state, { bundle });
}

export function isLit(state, row, col) {
  const free = gateAt(circuitOf(state), row, col) === null;
  if (state.moving !== null) return free;
  if (state.pending !== null) return free && row === state.pending.row && col !== state.pending.control;
  return free && state.hand !== null;
}

export function hintKey(state) {
  if (state.moving !== null) return 'circuit.hintMove';
  if (state.pending !== null) return 'circuit.hintTarget';
  if (state.hand !== null) return 'circuit.hintPlace';
  if (state.selected !== null) return 'circuit.hintSelected';
  return 'circuit.hint';
}

export function effectKey(state) {
  if (state.effect === null || state.effect === 'invalid') return null;
  return `circuit.${state.effect}`;
}

function pieceAt(state, target) {
  if (target === null) return null;
  return gateAt(circuitOf(state), target.row, target.col)?.piece ?? null;
}

export function effectPiece(state, before) {
  if (state.effect === 'placed') return before.hand ?? before.pending?.piece ?? null;
  if (state.effect === 'removed') return pieceAt(before, before.selected);
  if (state.effect === 'moved') return pieceAt(before, before.moving);
  return null;
}
