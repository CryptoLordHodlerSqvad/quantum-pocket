import { createChart, niceTicks } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { isGates } from '../chapters/ch11-gates.js';
import { isPlate } from '../chapters/ch11-plate.js';
import { formatNumber } from '../i18n/format.js';

const STEP_CHART_HEIGHT = 220;
const GATES_X_TICK = 10;
const OTHER_X_TICK = 0.5;
const SMALL_Y_MAX = 4;
const MEDIUM_Y_MAX = 100;
const SMALL_Y_TICK = 0.5;
const MEDIUM_Y_TICK = 20;
const LARGE_Y_TICK = 50;

function xTickStep(experiment) {
  return isGates(experiment) ? GATES_X_TICK : OTHER_X_TICK;
}

function yTickStep(yMax) {
  if (yMax <= SMALL_Y_MAX) return SMALL_Y_TICK;
  if (yMax <= MEDIUM_Y_MAX) return MEDIUM_Y_TICK;
  return LARGE_Y_TICK;
}

function axisLabels(t, experiment) {
  if (isPlate(experiment)) return { x: t('ch11.step.plateX'), y: t('ch11.step.plateY') };
  if (isGates(experiment)) return { x: t('ch11.step.gatesX'), y: t('ch11.step.gatesY') };
  return { x: t('ch11.axisX'), y: t('ch11.axisY') };
}

/** Chart for one step of chapter 11: the x axis depends on the step's experiment. */
export function interferometerStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const lang = doc.documentElement.lang;
  const x = kindOf(scoped).domain(scoped);
  return createChart({
    doc,
    x,
    y: [0, run.yMax],
    labels: axisLabels(t, run.experiment),
    ticks: {
      x: niceTicks(...x, xTickStep(run.experiment)).map((value) => ({
        value,
        label: formatNumber(lang, value),
      })),
      y: niceTicks(0, run.yMax, yTickStep(run.yMax)).map((value) => ({
        value,
        label: formatNumber(lang, value),
      })),
    },
    height: STEP_CHART_HEIGHT,
    className: 'chart',
  });
}
