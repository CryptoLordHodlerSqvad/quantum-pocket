import { element, button } from './chapter-views.js';
import { rangeInput } from './explore-parts.js';

export function seriesGroup(doc, t, series, onPick) {
  const group = element(doc, 'div', 'explore-series');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', t('ch04.explore.arrival'));
  const buttons = series.map((item) => {
    const node = button(doc, t(item.key), () => onPick(item.id));
    node.dataset.series = item.id;
    return node;
  });
  group.append(...buttons);
  return { element: group, buttons };
}

export function sliderRow(doc, t, bounds, { onStep, onValue }) {
  const lower = button(doc, '−', () => onStep(-1));
  lower.id = 'explore-lower';
  lower.setAttribute('aria-label', t('ch04.explore.lower'));
  const higher = button(doc, '+', () => onStep(1));
  higher.id = 'explore-higher';
  higher.setAttribute('aria-label', t('ch04.explore.higher'));
  const range = rangeInput(doc, bounds, 1, onValue);
  range.id = 'explore-upper';
  range.setAttribute('aria-label', t('ch04.explore.upper'));
  const row = element(doc, 'div', null, 'explore-row');
  row.append(lower, range, higher);
  return { element: row, range };
}
