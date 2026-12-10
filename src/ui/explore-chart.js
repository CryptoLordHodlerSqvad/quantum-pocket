import { createChart, niceTicks } from './chart.js';
import { formatNumber } from '../i18n/format.js';

export const Y_MAX = 1.1;
const X_RANGE = [0, 5];
const Y_TICKS = [0, 0.5, 1];
const CURVES = [
  ['planck', 'curve-hypothesis'],
  ['wien', 'curve-ghost'],
  ['rayleighJeans', 'curve-today'],
];

function tick(lang, value) {
  return { value, label: formatNumber(lang, value) };
}

function curvePoints(curve, key) {
  return curve.lambdas.map((lambda, i) => ({ x: lambda * 1e6, y: curve[key][i] }));
}

export function createExploreChart({ doc, t, lang }) {
  const chart = createChart({
    doc,
    x: X_RANGE,
    y: [0, Y_MAX],
    labels: { x: t('explore.axisX'), y: t('explore.axisY') },
    ticks: {
      x: niceTicks(X_RANGE[0], X_RANGE[1], 1).map((value) => tick(lang, value)),
      y: Y_TICKS.map((value) => tick(lang, value)),
    },
  });
  return {
    element: chart.element,
    update(curve) {
      for (const [key, cssClass] of CURVES) chart.setCurve(key, curvePoints(curve, key), cssClass);
    },
  };
}
