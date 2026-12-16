import { createChart, niceTicks } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { formatNumber } from '../i18n/format.js';

const STEP_CHART_HEIGHT = 220;

/** Chart for one step of chapter 6: wavelength in pm on x, no vertical ticks. */
export function spectrumStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const kind = kindOf(scoped);
  const lang = doc.documentElement.lang;
  const x = kind.domain(scoped);
  return createChart({
    doc,
    x,
    y: kind.range(scoped),
    labels: { x: t('ch06.axisX'), y: t('ch06.axisY') },
    ticks: {
      x: niceTicks(...x, 2).map((value) => ({ value, label: formatNumber(lang, value) })),
      y: [],
    },
    height: STEP_CHART_HEIGHT,
    className: 'chart',
  });
}
