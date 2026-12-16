import { createChart, niceTicks } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { stepShape } from '../chapters/ch08-steps.js';
import { formatNumber } from '../i18n/format.js';

const STEP_CHART_HEIGHT = 220;

/** Chart for one step of chapter 8: plate nm or packet degrees on x, no vertical ticks. */
export function orbitalStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const kind = kindOf(scoped);
  const lang = doc.documentElement.lang;
  const x = kind.domain(scoped);
  const plate = stepShape(run.experiment) === 'plate';
  return createChart({
    doc,
    x,
    y: kind.range(scoped),
    labels: {
      x: t(plate ? 'ch08.step.axis.plateX' : 'ch08.step.axis.packetX'),
      y: t(plate ? 'ch08.step.axis.plateY' : 'ch08.step.axis.packetY'),
    },
    ticks: {
      x: niceTicks(...x, plate ? 2 : 90).map((value) => ({
        value,
        label: formatNumber(lang, value),
      })),
      y: [],
    },
    height: STEP_CHART_HEIGHT,
    className: plate ? 'chart chart-plate' : 'chart',
  });
}
