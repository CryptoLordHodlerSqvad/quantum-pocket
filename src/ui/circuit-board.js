import { gateAt } from '../game/circuit.js';
import { circuitOf, isLit } from '../game/circuit-editor-state.js';
import { MAX_ROWS, pieceOf } from '../game/circuit-pieces.js';
import { columnGroups } from '../game/circuit-view.js';
import { bundleLabel, cellLabel, pieceName } from './circuit-labels.js';

function el(doc, tag, className) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  return node;
}

function button(doc, className, focus) {
  const node = el(doc, 'button', className);
  node.type = 'button';
  node.dataset.focus = focus;
  return node;
}

function span(cols) {
  return { from: cols[0] + 1, to: cols[cols.length - 1] + 1 };
}

function columnsOf(cols) {
  return cols.map((col) => ({ cols: [col] }));
}

function sameGate(circuit, cell, gate) {
  return cell !== null && gate !== null && gateAt(circuit, cell.row, cell.col) === gate;
}

function isSelected(state, circuit, gate) {
  return sameGate(circuit, state.selected, gate) || sameGate(circuit, state.moving, gate);
}

function isWire(circuit, row, col) {
  return circuit.gates.some((gate) => gate.row === row
    && pieceOf(gate.piece)?.kind === 'two'
    && col > Math.min(...gate.cols)
    && col < Math.max(...gate.cols));
}

function edgeClasses(gate, col) {
  const edges = [];
  if (col === gate.cols[0]) edges.push('block-start');
  if (col === gate.cols.at(-1)) edges.push('block-end');
  return edges;
}

function gateClasses(gate, col) {
  if (gate === null) return [];
  const kind = pieceOf(gate.piece)?.kind;
  const base = ['is-occupied'];
  if (kind === 'block') return [...base, 'is-block', ...edgeClasses(gate, col)];
  if (kind !== 'two') return base;
  if (gate.piece === 'SWAP') return [...base, 'is-swap'];
  return [...base, col === gate.cols[0] ? 'is-control' : 'is-target'];
}

function wireEnds(gate, col) {
  if (gate === null || pieceOf(gate.piece)?.kind !== 'two') return [];
  if (col === Math.min(...gate.cols)) return ['wire-left'];
  if (col === Math.max(...gate.cols)) return ['wire-right'];
  return [];
}

const isPendingCell = (state, row, col) => state.pending?.row === row && state.pending?.control === col;

function pendingName(t, state, row, col) {
  const content = t('circuit.control', { params: { piece: pieceName(t, state.pending.piece) } });
  return t('circuit.cell', { params: { qubit: col + 1, step: row + 1, content } });
}

function cellClasses(state, circuit, row, col, gate) {
  const classes = [];
  if (isLit(state, row, col)) classes.push('is-lit');
  if (isSelected(state, circuit, gate)) classes.push('is-selected');
  if (gate === null && isWire(circuit, row, col)) classes.push('is-wire');
  if (isPendingCell(state, row, col)) classes.push('is-pending');
  return [...classes, ...gateClasses(gate, col), ...wireEnds(gate, col)];
}

function glyph(t, gate, col) {
  if (gate === null) return '';
  const kind = pieceOf(gate.piece)?.kind;
  if (kind === 'single') return pieceName(t, gate.piece);
  if (kind === 'block') return col === gate.cols[0] ? pieceName(t, gate.piece) : '';
  if (gate.piece === 'SWAP') return '×';
  if (col === gate.cols[0]) return '●';
  return gate.piece === 'CNOT' ? '⊕' : '●';
}

/** One single-qubit cell of the board or of a bundle panel. */
export function cellButton(doc, t, state, row, col, onCell) {
  const circuit = circuitOf(state);
  const gate = gateAt(circuit, row, col);
  const node = button(doc, 'circuit-cell', `cell-${row}-${col}`);
  const pending = isPendingCell(state, row, col);
  node.setAttribute('aria-label', pending ? pendingName(t, state, row, col) : cellLabel(t, circuit, row, col));
  node.classList.add(...cellClasses(state, circuit, row, col, gate));
  node.textContent = pending ? '●' : glyph(t, gate, col);
  node.addEventListener('click', () => onCell(row, col));
  return node;
}

function gatesIn(circuit, row, cols) {
  return new Set(cols.map((col) => gateAt(circuit, row, col)).filter((gate) => gate !== null)).size;
}

function bundleCell(doc, t, state, row, group, index, onBundle) {
  const circuit = circuitOf(state);
  const node = button(doc, 'circuit-bundle-cell', `bundle-${index}-${row}`);
  node.setAttribute('aria-expanded', 'false');
  node.setAttribute('aria-label', bundleLabel(t, circuit, row, group.cols));
  const count = gatesIn(circuit, row, group.cols);
  node.textContent = count > 0 ? String(count) : '';
  node.addEventListener('click', () => onBundle(index));
  return node;
}

function bundleHead(doc, t, group, index, onBundle) {
  const node = button(doc, 'circuit-bundle-head', `bundle-${index}`);
  node.setAttribute('aria-expanded', 'false');
  node.setAttribute('aria-label', t('circuit.qubits', { params: span(group.cols) }));
  node.textContent = t('circuit.qubitsShort', { params: span(group.cols) });
  node.addEventListener('click', () => onBundle(index));
  return node;
}

function headCell(doc, t, group, index, onBundle) {
  const th = el(doc, 'th');
  th.setAttribute('scope', 'col');
  if (group.cols.length > 1) {
    th.append(bundleHead(doc, t, group, index, onBundle));
    return th;
  }
  const qubit = group.cols[0] + 1;
  th.setAttribute('aria-label', t('circuit.qubit', { params: { qubit } }));
  th.textContent = t('circuit.qubitShort', { params: { qubit } });
  return th;
}

function headRow(doc, t, groups, onBundle) {
  const tr = el(doc, 'tr');
  tr.append(el(doc, 'td', 'circuit-step'), ...groups.map((group, i) => headCell(doc, t, group, i, onBundle)));
  const thead = el(doc, 'thead');
  thead.append(tr);
  return thead;
}

function bodyCell(doc, t, state, row, group, index, handlers) {
  const td = el(doc, 'td');
  const single = group.cols.length === 1;
  td.append(single
    ? cellButton(doc, t, state, row, group.cols[0], handlers.onCell)
    : bundleCell(doc, t, state, row, group, index, handlers.onBundle));
  return td;
}

function bodyRow(doc, t, state, groups, row, handlers) {
  const tr = el(doc, 'tr');
  const step = el(doc, 'th', 'circuit-step');
  step.setAttribute('scope', 'row');
  step.setAttribute('aria-label', t('circuit.step', { params: { step: row + 1 } }));
  step.textContent = String(row + 1);
  const cells = groups.map((group, i) => bodyCell(doc, t, state, row, group, i, handlers));
  tr.append(step, ...cells);
  return tr;
}

function gridTable(doc, t, state, groups, handlers) {
  const table = el(doc, 'table', 'circuit-board');
  table.setAttribute('aria-label', t('circuit.board'));
  const caption = el(doc, 'caption', 'circuit-caption');
  caption.textContent = t('circuit.boardCaption');
  const tbody = el(doc, 'tbody');
  tbody.append(...Array.from({ length: MAX_ROWS }, (_, row) => bodyRow(doc, t, state, groups, row, handlers)));
  table.append(caption, headRow(doc, t, groups, handlers.onBundle), tbody);
  return table;
}

/** The board: one column per group of columns, one row per step. */
export function renderBoard(doc, t, state, handlers) {
  return gridTable(doc, t, state, columnGroups(circuitOf(state).qubits), handlers);
}

/** The panel with the columns of the open bundle, or null when no bundle is open. */
export function renderBundlePanel(doc, t, state, { onCell, onBack }) {
  if (state.bundle === null) return null;
  const group = columnGroups(circuitOf(state).qubits)[state.bundle];
  const section = el(doc, 'section', 'circuit-bundle-panel');
  const heading = el(doc, 'h2');
  heading.textContent = t('circuit.qubits', { params: span(group.cols) });
  const back = button(doc, null, 'bundle-back');
  back.textContent = t('action.back');
  back.addEventListener('click', onBack);
  section.append(heading, back, gridTable(doc, t, state, columnsOf(group.cols), { onCell }));
  return section;
}
