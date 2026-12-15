import { createChart } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { evenGrid } from '../chapters/spectrum.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const QUESTION_MARK = 'M-13-11a13 13 0 1 1 18.5 11.8c-3.9 1.8-5.5 4.4-5.5 8.7v5M0 22v2';
const THUMB_SAMPLES = 64;
const THUMB_DOT = 1.5;

const THUMB = {
  width: 320,
  height: 120,
  margin: { left: 4, right: 4, top: 20, bottom: 20 },
};

export function thumbChart(doc, t, chapter) {
  const kind = kindOf(chapter);
  return createChart({
    doc,
    x: kind.domain(chapter),
    ...THUMB,
    y: kind.range(chapter),
    labels: { x: t(kind.thumbKeys.x), y: t(kind.thumbKeys.y) },
    decorative: true,
    className: 'chart chart-thumb',
  });
}

export function curveThumb(doc, t, chapter, hypothesis, points = []) {
  const kind = kindOf(chapter);
  const chart = thumbChart(doc, t, chapter);
  const dots = kind.thumbPoints?.(chapter, hypothesis.formula) ?? [];
  if (dots.length > 0) {
    for (const dot of dots) {
      chart.addPoint({ x: dot.x, y: dot.y, sigma: dot.sigma, r: THUMB_DOT });
    }
  } else {
    const [from, to] = kind.domain(chapter);
    const curve = kind.thumbCurve?.(chapter, hypothesis.id) ?? kind.curve(chapter, hypothesis.formula, evenGrid(from, to, THUMB_SAMPLES));
    if (curve.length) chart.setCurve(hypothesis.id, curve, 'curve-hypothesis');
  }
  for (const point of points) {
    chart.addPoint({ x: point.x, y: point.y, sigma: point.sigma });
  }
  return chart.element;
}

export function unknownThumb(doc, t, chapter) {
  const { element } = thumbChart(doc, t, chapter);
  const { width, height, margin } = THUMB;
  const mark = doc.createElementNS(SVG_NS, 'path');
  mark.setAttribute('d', QUESTION_MARK);
  mark.setAttribute('transform', `translate(${width / 2} ${(margin.top + height - margin.bottom) / 2})`);
  mark.setAttribute('class', 'curve-hypothesis');
  element.querySelector('.chart-curves').append(mark);
  return element;
}
