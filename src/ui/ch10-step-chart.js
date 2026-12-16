import { createChart, niceTicks } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { formatNumber } from '../i18n/format.js';

const STEP_CHART_HEIGHT = 220;
const Y_TICK = 0.05;

/** Chart for one step of chapter 10: pairs counted per angle (log scale) on x, Freedman's delta on y. */
export function bellStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const lang = doc.documentElement.lang;
  const kind = kindOf(scoped);
  const x = kind.domain(scoped);
  const y = kind.range(scoped);
  return createChart({
    doc,
    x,
    y,
    labels: { x: t('ch10.step.axisX'), y: t('ch10.step.axisY') },
    ticks: {
      x: run.experiment.singleChannel.checkpoints.map((n) => ({
        value: Math.log2(n),
        label: formatNumber(lang, n),
      })),
      y: niceTicks(y[0], y[1], Y_TICK).map((value) => ({
        value,
        label: formatNumber(lang, value),
      })),
    },
    reference: 0,
    height: STEP_CHART_HEIGHT,
    className: 'chart',
  });
}
