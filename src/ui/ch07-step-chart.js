import { createChart, niceTicks } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { formatNumber } from '../i18n/format.js';

const STEP_CHART_HEIGHT = 220;
const X_TICK = 10;
const Y_TICK = 1;

/** Chart for one step of chapter 7: accelerating voltage in volts on x, collector current on y. */
export function wavesStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const lang = doc.documentElement.lang;
  const x = kindOf(scoped).domain(scoped);
  return createChart({
    doc,
    x,
    y: [0, run.yMax],
    labels: { x: t('ch07.step.axisX'), y: t('ch07.step.axisY') },
    ticks: {
      x: niceTicks(...x, X_TICK).map((value) => ({ value, label: formatNumber(lang, value) })),
      y: niceTicks(0, run.yMax, Y_TICK).map((value) => ({
        value,
        label: formatNumber(lang, value),
      })),
    },
    height: STEP_CHART_HEIGHT,
    className: 'chart',
  });
}
