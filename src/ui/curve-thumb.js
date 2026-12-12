import { createChart } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { evenGrid } from '../chapters/spectrum.js';

export const THUMB = {
  width: 320,
  height: 120,
  margin: { left: 4, right: 4, top: 20, bottom: 20 },
};
const THUMB_SAMPLES = 64;

export function curveThumb(doc, t, chapter, hypothesis, size, points = []) {
  const kind = kindOf(chapter);
  const [from, to] = kind.domain(chapter);
  const chart = createChart({
    doc,
    x: [from, to],
    ...size,
    y: kind.range(chapter),
    labels: { x: t(kind.thumbKeys.x), y: t(kind.thumbKeys.y) },
    decorative: true,
    className: 'chart chart-thumb',
  });
  const curve = kind.curve(chapter, hypothesis.formula, evenGrid(from, to, THUMB_SAMPLES));
  if (curve.length) chart.setCurve(hypothesis.id, curve, 'curve-hypothesis');
  for (const point of points) {
    chart.addPoint({ x: point.x, y: point.y, sigma: point.sigma });
  }
  return chart.element;
}
