import { gateAt } from '../game/circuit.js';
import {
  circuitOf,
  effectKey,
  effectPiece,
  hintKey,
  startEditor,
  tapBundle,
  tapCell,
  tapMove,
  tapPiece,
  tapRedo,
  tapRemove,
  tapUndo,
} from '../game/circuit-editor-state.js';
import { columnGroups } from '../game/circuit-view.js';
import { renderBoard, renderBundlePanel } from './circuit-board.js';
import { renderControls, renderDrawer } from './circuit-drawer.js';
import { pieceName } from './circuit-labels.js';
import { renderCircuitList } from './circuit-list.js';
import { loadCircuit, saveCircuit } from './circuit-store.js';

function el(doc, tag, className) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  return node;
}

function buildFrame(doc, t, root) {
  const title = el(doc, 'h1');
  title.textContent = t('circuit.title');
  const hint = el(doc, 'p', 'circuit-hint');
  hint.setAttribute('aria-live', 'polite');
  const stateView = el(doc, 'section', 'circuit-state');
  const stateTitle = el(doc, 'h2', 'circuit-state-title');
  stateTitle.id = 'circuit-state-title';
  stateTitle.textContent = t('circuit.stateView');
  stateView.setAttribute('aria-labelledby', stateTitle.id);
  stateView.append(stateTitle);
  const boardWrap = el(doc, 'div', 'circuit-board-wrap');
  const controls = el(doc, 'div');
  const drawer = el(doc, 'div');
  const run = el(doc, 'button', 'circuit-run');
  run.id = 'circuit-run';
  run.type = 'button';
  run.textContent = t('action.run');
  const list = el(doc, 'div');
  root.replaceChildren(title, hint, stateView, boardWrap, controls, drawer, run, list);
  return { hint, boardWrap, controls, drawer, run, list };
}

function pieceLabel(t, id) {
  return id === null ? '' : pieceName(t, id);
}

function activePiece(state) {
  if (state.hand !== null) return state.hand;
  if (state.pending !== null) return state.pending.piece;
  if (state.moving === null) return null;
  return gateAt(circuitOf(state), state.moving.row, state.moving.col)?.piece ?? null;
}

function hintText(t, next, before) {
  const effect = effectKey(next);
  if (effect !== null) return t(effect, { params: { piece: pieceLabel(t, effectPiece(next, before)) } });
  return t(hintKey(next), { params: { piece: pieceLabel(t, activePiece(next)) } });
}

function invalidKey(state) {
  if (state.moving !== null) return `cell-${state.moving.row}-${state.moving.col}`;
  return state.hand === null ? null : `piece-${state.hand}`;
}

/** Restores the circuit from storage, draws the editor in root and returns its handle. */
export function createCircuitEditor({
  doc, root, t, lang, depth, qubits, pieces, params, storage, storageKey, sound, onRun,
}) {
  let state = startEditor(loadCircuit(storage, storageKey, qubits), params);
  const groups = columnGroups(qubits);
  const view = buildFrame(doc, t, root);
  root.classList.add('circuit-editor');
  root.dataset.style = 'lab';

  function focusedKey() {
    return root.contains(doc.activeElement) ? doc.activeElement.dataset.focus ?? null : null;
  }

  function focusAfter(key) {
    if (key === null) return;
    root.querySelector(`[data-focus="${key}"]`)?.focus();
  }

  function flashInvalid(next) {
    const key = invalidKey(next);
    const node = key === null ? null : root.querySelector(`[data-focus="${key}"]`);
    if (node === null) return;
    node.classList.add('is-invalid');
    node.addEventListener('animationend', () => node.classList.remove('is-invalid'), { once: true });
  }

  function signal(next) {
    if (next.effect === 'placed') sound?.tick?.();
    if (next.effect !== 'invalid') return;
    sound?.thud?.();
    flashInvalid(next);
  }

  function redraw(before) {
    view.boardWrap.replaceChildren(state.bundle === null
      ? renderBoard(doc, t, state, handlers)
      : renderBundlePanel(doc, t, state, handlers));
    view.controls.replaceChildren(renderControls(doc, t, state, depth, handlers));
    view.drawer.replaceChildren(renderDrawer(doc, t, pieces, state, handlers.onPiece));
    view.list.replaceChildren(renderCircuitList(doc, t, lang, circuitOf(state)));
    view.hint.textContent = hintText(t, state, before);
  }

  function dispatch(next, focusKey) {
    const before = state;
    const keep = focusedKey();
    state = next;
    if (circuitOf(next) !== circuitOf(before)) saveCircuit(storage, storageKey, circuitOf(next));
    redraw(before);
    signal(next);
    focusAfter(focusKey ?? keep);
  }

  const handlers = {
    onCell: (row, col) => dispatch(tapCell(state, row, col), null),
    onBundle: (index) => {
      const next = tapBundle(state, index);
      dispatch(next, next.bundle === null ? `bundle-${index}` : `cell-0-${groups[index].cols[0]}`);
    },
    onBack: () => dispatch(tapBundle(state, state.bundle), `bundle-${state.bundle}`),
    onPiece: (id) => dispatch(tapPiece(state, id), `piece-${id}`),
    onRemove: () => {
      const selected = state.selected;
      dispatch(tapRemove(state), selected === null ? null : `cell-${selected.row}-${selected.col}`);
    },
    onMove: () => dispatch(tapMove(state), null),
    onUndo: () => dispatch(tapUndo(state), null),
    onRedo: () => dispatch(tapRedo(state), null),
  };

  view.run.addEventListener('click', () => onRun(circuitOf(state)));
  redraw(state);

  return {
    state: () => ({
      circuit: circuitOf(state),
      hand: state.hand,
      pending: state.pending,
      selected: state.selected,
      moving: state.moving,
      bundle: state.bundle,
      hint: hintKey(state),
      effect: state.effect,
    }),
    destroy() {
      root.replaceChildren();
    },
  };
}
