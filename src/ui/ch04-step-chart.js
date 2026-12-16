import { createChart, niceTicks } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { formatNumber } from '../i18n/format.js';

const STEP_CHART_HEIGHT = 220;
const TICK_STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
const MAX_TICKS = 5;

/** Wavelength tick step: the first nice step giving at most MAX_TICKS ticks, 100 if none. */
export function plateTickStep(min, max) {
  return TICK_STEPS.find((step) => (max - min) / step <= MAX_TICKS) ?? 100;
}

/** Chart for one step of chapter 4: wavelength in nm on x, no vertical ticks. */
export function plateStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const kind = kindOf(scoped);
  const lang = doc.documentElement.lang;
  const x = kind.domain(scoped);
  const step = plateTickStep(...x);
  return createChart({
    doc,
    x,
    y: kind.range(scoped),
    labels: { x: t('ch04.axisX'), y: t('ch04.axisY') },
    ticks: {
      x: niceTicks(...x, step).map((value) => ({
        value,
        label: formatNumber(lang, value, { maximumFractionDigits: step < 1 ? 1 : 0 }),
      })),
      y: [],
    },
    height: STEP_CHART_HEIGHT,
    className: 'chart chart-plate',
  });
}
