import { element, button } from './chapter-views.js';
import { formatList } from '../i18n/format.js';
import { formatTimes } from './predict-axis.js';
import { step } from './orbital-state.js';

const KEYS = ['n', 'l', 'm'];
const LABEL_KEYS = { n: 'lab.labelN', l: 'lab.labelL', m: 'lab.labelM' };

function stepButton(doc, { id, text, label, onTap }) {
  const node = button(doc, text, onTap);
  node.id = id;
  node.setAttribute('aria-label', label);
  return node;
}

export function turnRow(doc, t, { onTurn, onSlice }) {
  const left = stepButton(doc, {
    id: 'explore-turn-left',
    text: '\u27F2',
    label: t('lab.rotateLeft'),
    onTap: () => onTurn(-1),
  });
  const slice = button(doc, t('ch08.explore.slice'), onSlice);
  slice.id = 'explore-slice';
  slice.setAttribute('aria-pressed', 'false');
  const right = stepButton(doc, {
    id: 'explore-turn-right',
    text: '\u27F3',
    label: t('lab.rotateRight'),
    onTap: () => onTurn(1),
  });
  const row = element(doc, 'div', null, 'explore-row ch08-turns');
  row.append(left, slice, right);
  return { element: row, slice };
}

function orbitalRow(doc, t, key, onStep) {
  const name = t(LABEL_KEYS[key]);
  const row = element(doc, 'div', null, 'ch08-row');
  row.dataset.key = key;
  const label = element(doc, 'span', null, 'ch08-label');
  label.textContent = name;
  const less = stepButton(doc, {
    id: `explore-${key}-less`,
    text: '\u2212',
    label: t('lab.decrease', { params: { name } }),
    onTap: () => onStep(key, -1),
  });
  const value = element(doc, 'span', null, 'ch08-value');
  const more = stepButton(doc, {
    id: `explore-${key}-more`,
    text: '+',
    label: t('lab.increase', { params: { name } }),
    onTap: () => onStep(key, 1),
  });
  const steps = element(doc, 'div', null, 'ch08-steps');
  steps.append(less, value, more);
  row.append(label, steps);
  return { row, value, less, more };
}

export function orbitalRows(doc, t, onStep) {
  const list = element(doc, 'div', 'ch08-orbital');
  const rows = {};
  for (const key of KEYS) {
    const { row, ...controls } = orbitalRow(doc, t, key, onStep);
    list.append(row);
    rows[key] = controls;
  }
  return { element: list, rows };
}

export function updateRows(rows, orbital) {
  for (const [key, { value, less, more }] of Object.entries(rows)) {
    value.textContent = String(orbital[key]);
    less.setAttribute('aria-disabled', String(step(orbital, key, -1)[key] === orbital[key]));
    more.setAttribute('aria-disabled', String(step(orbital, key, 1)[key] === orbital[key]));
  }
}

export function shellText(t, lang, name, radii) {
  if (radii.length === 0) return t('ch08.explore.noShell', { params: { name } });
  const list = formatList(lang, radii.map((radius) => formatTimes(lang, radius, 0)));
  return t('ch08.explore.shells', { params: { name, count: radii.length, radii: list } });
}
