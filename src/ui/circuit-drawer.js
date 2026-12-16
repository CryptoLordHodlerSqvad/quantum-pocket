import { circuitOf } from '../game/circuit-editor-state.js';
import { blockView } from '../game/circuit-blocks.js';
import { gateAt } from '../game/circuit.js';
import { canRedo, canUndo } from '../game/circuit-history.js';
import { pieceOf } from '../game/circuit-pieces.js';
import { opText, pieceName } from './circuit-labels.js';

function el(doc, tag, className) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  return node;
}

function button(doc, className, focus, label, onTap) {
  const node = el(doc, 'button', className);
  node.type = 'button';
  node.dataset.focus = focus;
  node.textContent = label;
  node.addEventListener('click', onTap);
  return node;
}

function actionButton(doc, label, focus, enabled, onTap) {
  const node = button(doc, null, focus, label, onTap);
  node.setAttribute('aria-disabled', String(!enabled));
  return node;
}

function pieceButton(doc, t, id, state, onPiece) {
  const node = button(doc, 'circuit-piece', `piece-${id}`, pieceName(t, id), () => onPiece(id));
  const pressed = state.hand === id || state.pending?.piece === id;
  node.setAttribute('aria-pressed', String(pressed));
  node.dataset.kind = pieceOf(id).kind;
  return node;
}

/** The gate drawer: one toggle button per piece id. */
export function renderDrawer(doc, t, ids, state, onPiece) {
  const group = el(doc, 'div', 'circuit-drawer');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', t('circuit.drawer'));
  group.append(...ids.map((id) => pieceButton(doc, t, id, state, onPiece)));
  return group;
}

function opItem(doc, t, op) {
  const li = el(doc, 'li');
  li.textContent = opText(t, op);
  return li;
}

function blockOps(doc, t, gate, depth) {
  const ops = blockView(gate, depth)?.ops;
  if (!ops) return [];
  const heading = el(doc, 'p');
  heading.textContent = t('circuit.blockOps');
  const list = el(doc, 'ol');
  list.append(...ops.map((op) => opItem(doc, t, op)));
  return [heading, list];
}

function selectedBox(doc, t, state, depth, { onRemove, onMove }) {
  const { row, col } = state.selected;
  const gate = gateAt(circuitOf(state), row, col);
  const box = el(doc, 'div', 'circuit-selected');
  const menu = el(doc, 'p');
  menu.textContent = t('circuit.menu', { params: { piece: pieceName(t, gate.piece), step: row + 1 } });
  box.append(
    menu,
    button(doc, null, 'remove', t('action.remove'), onRemove),
    button(doc, null, 'move', t('action.move'), onMove),
    ...blockOps(doc, t, gate, depth),
  );
  return box;
}

/** Remove, move, undo and redo; undo and redo stay tappable at their limit and do nothing there. */
export function renderControls(doc, t, state, depth, handlers) {
  const controls = el(doc, 'div', 'circuit-controls');
  if (state.selected) controls.append(selectedBox(doc, t, state, depth, handlers));
  controls.append(
    actionButton(doc, t('action.undo'), 'undo', canUndo(state.history), handlers.onUndo),
    actionButton(doc, t('action.redo'), 'redo', canRedo(state.history), handlers.onRedo),
  );
  return controls;
}
