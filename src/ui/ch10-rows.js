import { element } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';

export function countRow(doc, t, count) {
  const row = element(doc, 'p', 'chapter-count');
  row.textContent = t('ch10.pairs', { params: { count } });
  return row;
}

export function estimateText(t, lang, estimate) {
  if (estimate === null) return t('ch10.estimate.none');
  const params = {
    s: formatTimes(lang, estimate.S, 2),
    error: formatTimes(lang, estimate.error, 2),
  };
  return t('ch10.estimate', { params });
}

export function estimateRow(doc, t, estimate) {
  const row = element(doc, 'p', 'ch10-estimate');
  row.textContent = estimateText(t, doc.documentElement.lang, estimate);
  return row;
}

export function sidesText(t, lang, shares) {
  if (shares === null) return '';
  const params = {
    left: formatTimes(lang, shares.left * 100, 1),
    right: formatTimes(lang, shares.right * 100, 1),
  };
  return t('ch10.sides', { params });
}

export function sidesRow(doc, t, shares) {
  const row = element(doc, 'p', 'ch10-sides');
  row.textContent = sidesText(t, doc.documentElement.lang, shares);
  return row;
}

export function flashClass(passed) {
  return passed ? 'ch10-flash on' : 'ch10-flash';
}

function flashCell(doc, t, id, label, passed) {
  const cell = element(doc, 'span', id, flashClass(passed));
  cell.textContent = t(label);
  return cell;
}

export function flashRow(doc, t, pair) {
  const row = element(doc, 'div', 'ch10-pair');
  row.setAttribute('aria-hidden', 'true');
  row.append(
    flashCell(doc, t, 'ch10-flash-left', 'ch10.left', pair?.a === 1),
    flashCell(doc, t, 'ch10-flash-right', 'ch10.right', pair?.b === 1),
  );
  return row;
}

export function setFlashes(doc, pair) {
  const left = doc.getElementById('ch10-flash-left');
  const right = doc.getElementById('ch10-flash-right');
  if (left) left.className = flashClass(pair?.a === 1);
  if (right) right.className = flashClass(pair?.b === 1);
}

export function wallLegend(doc, t, chapter) {
  const legend = element(doc, 'p', 'ch10-wall', 'legend-wall');
  legend.textContent = t('ch10.wall', { params: { wall: chapter.experiment.wallS } });
  return legend;
}

export function liveRegion(doc) {
  const live = element(doc, 'div', 'ch10-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  return live;
}
