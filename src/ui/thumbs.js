import { createChart } from './chart.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const QUESTION_MARK = 'M-13-11a13 13 0 1 1 18.5 11.8c-3.9 1.8-5.5 4.4-5.5 8.7v5M0 22v2';

const THUMB = {
  width: 320,
  height: 120,
  y: [0, 1.8],
  margin: { left: 4, right: 4, top: 20, bottom: 20 },
};

export function thumbChart(doc, t, temperatures) {
  return createChart({
    doc,
    x: [temperatures[0], temperatures.at(-1)],
    ...THUMB,
    labels: { x: t('chapter.thumbX'), y: t('chapter.thumbY') },
    decorative: true,
    className: 'chart chart-thumb',
  });
}

export function unknownThumb(doc, t, temperatures) {
  const { element } = thumbChart(doc, t, temperatures);
  const { width, height, margin } = THUMB;
  const mark = doc.createElementNS(SVG_NS, 'path');
  mark.setAttribute('d', QUESTION_MARK);
  mark.setAttribute('transform', `translate(${width / 2} ${(margin.top + height - margin.bottom) / 2})`);
  mark.setAttribute('class', 'curve-hypothesis');
  element.querySelector('.chart-curves').append(mark);
  return element;
}
