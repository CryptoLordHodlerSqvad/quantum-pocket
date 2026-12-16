import { createChart, niceTicks } from './chart.js';
import { celsius } from '../chapters/ch01.js';
import { formatNumber } from '../i18n/format.js';
import { drawCurves } from './details/curve-draw.js';
import { plateStepChart } from './ch04-step-chart.js';
import { photoStepChart } from './ch02-step-chart.js';
import { scatteringStepChart } from './ch03-step-chart.js';
import { spectrumStepChart } from './ch06-step-chart.js';
import { chamberStepChart } from './ch09-step-chart.js';
import { wavesStepChart } from './ch07-step-chart.js';
import { bellStepChart } from './ch10-step-chart.js';
import { interferometerStepChart } from './ch11-step-chart.js';
import { orbitalStepChart } from './ch08-step-chart.js';

export const POINT_DELAY_MS = 350;
const STEP_CHART_HEIGHT = 220;
const X_TICK_STEP = 400;
const KELVIN = 273.15;
const REFERENCE_Y = 1;

function yTickStep(yMax) {
  return yMax <= 2 ? 0.5 : 1;
}

function radiationStepChart({ doc, t, chapter, run }) {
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
    height: STEP_CHART_HEIGHT,
  });
}

const STEP_CHARTS = {
  radiation: radiationStepChart,
  photoelectric: photoStepChart,
  hydrogen: plateStepChart,
  scattering: scatteringStepChart,
  compton: spectrumStepChart,
  classical: chamberStepChart,
  waves: wavesStepChart,
  bell: bellStepChart,
  interferometer: interferometerStepChart,
  orbital: orbitalStepChart,
};

/** Chart for one step, chosen by the chapter's engine. */
export function stepChart(args) {
  const { engine } = args.chapter;
  if (!Object.hasOwn(STEP_CHARTS, engine)) {
    throw new RangeError(`no step chart for engine: ${engine}`);
  }
  return STEP_CHARTS[engine](args);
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
