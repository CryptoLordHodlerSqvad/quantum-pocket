import { formatNumber } from '../i18n/format.js';
import { svgElement } from './chart.js';

const MID = 70;

export function formatPercent(lang, value) {
  return formatNumber(lang, value, { style: 'percent', maximumFractionDigits: 0 });
}

function line(doc, x1, y1, x2, y2, className) {
  return svgElement(doc, 'line', { x1, y1, x2, y2, class: className });
}

function label(doc, text, x, y) {
  const node = svgElement(doc, 'text', { x, y, 'text-anchor': 'middle' });
  node.textContent = text;
  return node;
}

function magnetNodes(doc, id, x) {
  const cx = x + 26;
  const axis =
    id === 'z'
      ? line(doc, cx, MID - 12, cx, MID + 12, 'ch05-axis')
      : line(doc, cx - 12, MID, cx + 12, MID, 'ch05-axis');
  const body = svgElement(doc, 'rect', {
    x,
    y: MID - 20,
    width: 52,
    height: 40,
    class: 'ch05-magnet',
    'data-magnet': id,
  });
  return [body, axis];
}

function forkNodes(doc, lang, { plus, minus }, x) {
  return [
    line(doc, x + 52, MID, x + 72, MID + 20, 'ch05-beam'),
    line(doc, x + 66, MID + 26, x + 78, MID + 14, 'ch05-stop'),
    label(doc, formatPercent(lang, plus), x + 74, MID - 8),
    label(doc, formatPercent(lang, minus), x + 72, MID + 40),
  ];
}

function lastNodes(doc, lang, { plus, minus }, x) {
  return [
    line(doc, x + 52, MID, x + 92, MID - 24, 'ch05-beam'),
    line(doc, x + 52, MID, x + 92, MID + 24, 'ch05-beam'),
    label(doc, formatPercent(lang, plus), x + 82, MID - 30),
    label(doc, formatPercent(lang, minus), x + 82, MID + 42),
  ];
}

export function chainSvg(doc, splits, lang) {
  const svg = svgElement(doc, 'svg', {
    viewBox: '0 0 360 140',
    class: 'ch05-drawing',
    'aria-hidden': 'true',
  });
  svg.append(svgElement(doc, 'rect', { x: 4, y: 52, width: 28, height: 36, class: 'ch05-oven' }));
  splits.forEach((split, k) => {
    const x = 60 + 96 * k;
    const last = k === splits.length - 1;
    svg.append(
      line(doc, k === 0 ? 32 : x - 44, MID, x, MID, 'ch05-beam'),
      ...magnetNodes(doc, split.id, x),
      ...(last ? lastNodes(doc, lang, split, x) : forkNodes(doc, lang, split, x)),
    );
  });
  return svg;
}
