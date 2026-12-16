import { createChart, niceTicks } from './chart.js';
import { celsius } from '../chapters/ch01.js';
import { formatNumber } from '../i18n/format.js';
import { natureHeight } from './nature-rules.js';
import { drawCurves } from './details/curve-draw.js';

export const POINT_DELAY_MS = 350;
const X_TICK_STEP = 400;
const KELVIN = 273.15;
const REFERENCE_Y = 1;

function yTickStep(yMax) {
  return yMax <= 2 ? 0.5 : 1;
}

/** Chart for one step of chapter 1, with the vertical range of that step. */
export function stepChart({ doc, t, chapter, run }) {
  const { experiment } = run;
  const temperatures = experiment.temperatures;
  const lang = doc.documentElement.lang;
  const label = (value) => formatNumber(lang, value);
  const yStep = yTickStep(run.yMax);
  return createChart({
    doc,
    x: [temperatures[0], temperatures.at(-1)],
    y: [0, run.yMax],
    labels: {
      x: t('chapter.axisX'),
      y: t('chapter.axisY', { params: { reference: Math.round(celsius(experiment.reference)) } }),
    },
    ticks: {
      x: niceTicks(celsius(temperatures[0]), celsius(temperatures.at(-1)), X_TICK_STEP).map(
        (c) => ({ value: c + KELVIN, label: label(c) }),
      ),
      y: niceTicks(0, run.yMax, yStep).map((value) => ({ value, label: label(value) })),
    },
    reference: REFERENCE_Y,
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
  });
}

/** Adds every measured point of the step; returns how many were added. */
export function drawPoints(chart, run, stagger = true) {
  run.points.forEach((point, i) => {
    const group = chart.addPoint(point);
    group.classList.add('step-point');
    if (stagger) group.style.animationDelay = `${i * POINT_DELAY_MS}ms`;
  });
  return run.points.length;
}

/** Draws the law curve of the step over the points. */
export function drawLaw(chart, run) {
  chart.setCurve('law', run.curve, 'curve-hypothesis');
  drawCurves(chart.element);
}
