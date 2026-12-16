import { createChart, niceTicks } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { formatNumber } from '../i18n/format.js';

const STEP_CHART_HEIGHT = 220;
const X_TICK = 30;
const Y_TICK = 1;

/** Chart for one step of chapter 3: deflection angle in degrees on x, alphas per million on a log y. */
export function scatteringStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const kind = kindOf(scoped);
  const lang = doc.documentElement.lang;
  const x = kind.domain(scoped);
  const y = kind.range(scoped);
  return createChart({
    doc,
    x,
    y,
    labels: { x: t('ch03.axisX'), y: t('ch03.axisY') },
    ticks: {
      x: niceTicks(...x, X_TICK).map((value) => ({ value, label: formatNumber(lang, value) })),
      y: niceTicks(...y, Y_TICK).map((value) => ({
        value,
        label: formatNumber(lang, 10 ** value),
      })),
    },
    height: STEP_CHART_HEIGHT,
    className: 'chart',
  });
}
