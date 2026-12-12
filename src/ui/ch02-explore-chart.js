import { createChart, niceTicks } from './chart.js';
import { formatNumber } from '../i18n/format.js';
import { energyAt, frequencyTHz, thresholdTHz, workFunctionOf } from '../chapters/ch02.js';

const Y_RANGE = Object.freeze([0, 3.5]);
const X_TICK = 200;
const Y_MAX_TICK = 3;

function ticksOf(lang, values) {
  return values.map((value) => ({ value, label: formatNumber(lang, value) }));
}

function drawCurves(chart, chapter, metal, seen) {
  const { max } = chapter.explore.frequency;
  for (const id of seen) {
    const work = workFunctionOf(chapter, id);
    const curveClass = id === metal ? 'curve-hypothesis' : 'curve-ghost';
    const data = [
      { x: thresholdTHz(work), y: 0 },
      { x: max, y: energyAt(max, work) },
    ];
    chart.setCurve(id, data, curveClass);
  }
}

function drawLines(chart, chapter, metal) {
  const work = workFunctionOf(chapter, metal);
  for (const wavelength of chapter.experiment.lines) {
    const x = frequencyTHz(wavelength);
    const y = energyAt(x, work);
    if (y !== null) chart.addPoint({ x, y, sigma: 0 });
  }
}

function drawNow(chart, chapter, metal, thz) {
  const top = energyAt(thz, workFunctionOf(chapter, metal)) ?? 0;
  chart.setCurve('now', [{ x: thz, y: 0 }, { x: thz, y: top }], 'explore-now');
}

export function millikanChart({ doc, t, chapter, metal, seen, thz }) {
  const { min, max } = chapter.explore.frequency;
  const lang = doc.documentElement.lang;
  const chart = createChart({
    doc,
    x: [min, max],
    y: Y_RANGE,
    labels: { x: t('ch02.axisX'), y: t('ch02.axisY') },
    ticks: {
      x: ticksOf(lang, niceTicks(min, max, X_TICK)),
      y: ticksOf(lang, niceTicks(0, Y_MAX_TICK, 1)),
    },
  });
  drawCurves(chart, chapter, metal, seen);
  drawLines(chart, chapter, metal);
  drawNow(chart, chapter, metal, thz);
  return chart;
}
