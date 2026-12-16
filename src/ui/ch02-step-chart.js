import { createChart, niceTicks } from './chart.js';
import { kindOf } from '../chapters/kinds.js';
import { formatNumber } from '../i18n/format.js';

const STEP_CHART_HEIGHT = 220;
const TICK_STEPS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200];
const MAX_TICKS = 5;

/** Tick step: the first nice step giving at most MAX_TICKS ticks, 200 if none. */
export function photoTickStep(min, max) {
  return TICK_STEPS.find((step) => (max - min) / step <= MAX_TICKS) ?? 200;
}

/** Chart for one step of chapter 2: frequency or intensity on x, energy of the electrons on y. */
export function photoStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const kind = kindOf(scoped);
  const lang = doc.documentElement.lang;
  const x = kind.domain(scoped);
  const y = [0, run.yMax];
  const xStep = photoTickStep(...x);
  const yStep = photoTickStep(...y);
  const label = (value) => ({ value, label: formatNumber(lang, value) });
  return createChart({
    doc,
    x,
    y,
    labels: {
      x: run.experiment.x === 'intensity' ? t('ch02.step.axisIntensity') : t('ch02.axisX'),
      y: t('ch02.axisY'),
    },
    ticks: {
      x: niceTicks(...x, xStep).map(label),
      y: niceTicks(...y, yStep).map(label),
    },
    height: STEP_CHART_HEIGHT,
    className: 'chart chart-photo',
  });
}
