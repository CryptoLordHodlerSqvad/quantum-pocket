import { element } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';

export function countRow(doc, t, count) {
  const row = element(doc, 'p', 'chapter-count');
  row.textContent = t('ch11.photons', { params: { count } });
  return row;
}

export function cellClass(lit) {
  return lit ? 'ch11-cell on' : 'ch11-cell';
}

function cellText(t, n, count) {
  return t('ch11.clicks', { params: { n, count } });
}

function fillCell(node, t, n, count, last) {
  node.textContent = cellText(t, n, count);
  node.className = cellClass(last === n);
}

export function clickRow(doc, t, totals, last) {
  const row = element(doc, 'div', 'ch11-clicks');
  const d1 = element(doc, 'span', 'ch11-d1');
  const d2 = element(doc, 'span', 'ch11-d2');
  fillCell(d1, t, 1, totals.d1, last);
  fillCell(d2, t, 2, totals.d2, last);
  row.append(d1, d2);
  return row;
}

export function setClicks(doc, t, totals, last) {
  const d1 = doc.getElementById('ch11-d1');
  const d2 = doc.getElementById('ch11-d2');
  if (d1) fillCell(d1, t, 1, totals.d1, last);
  if (d2) fillCell(d2, t, 2, totals.d2, last);
}

export function traceLegend(doc, t) {
  const list = element(doc, 'ul', 'ch11-traces');
  const one = element(doc, 'li', null, 'ch11-trace-1');
  one.textContent = t('ch11.detector', { params: { n: 1 } });
  const two = element(doc, 'li', null, 'ch11-trace-2');
  two.textContent = t('ch11.detector', { params: { n: 2 } });
  list.append(one, two);
  return list;
}

export function estimateText(t, lang, estimate) {
  return t('ch11.estimate', {
    params: {
      v: formatTimes(lang, estimate.V, 2),
      error: formatTimes(lang, estimate.error, 2),
    },
  });
}

export function estimateRow(doc, t, estimate) {
  const row = element(doc, 'p', 'ch11-estimate');
  row.textContent = estimateText(t, doc.documentElement.lang, estimate);
  return row;
}

export function liveRegion(doc) {
  const live = element(doc, 'div', 'ch11-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  return live;
}
