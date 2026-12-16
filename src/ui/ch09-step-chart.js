import { createChart } from './chart.js';
import { kindOf } from '../chapters/kinds.js';

const STEP_CHART_HEIGHT = 220;

/** Chart for one step of chapter 9: the track plane, with the plate's line when there is lead. */
export function chamberStepChart({ doc, t, chapter, run }) {
  const scoped = { ...chapter, experiment: run.experiment };
  const kind = kindOf(scoped);
  return createChart({
    doc,
    x: kind.domain(scoped),
    y: kind.range(scoped),
    labels: { x: t(kind.thumbKeys.x), y: t(kind.thumbKeys.y) },
    ticks: { x: [], y: [] },
    reference: run.experiment.leadMm > 0 ? 0 : null,
    height: STEP_CHART_HEIGHT,
    className: 'chart',
  });
}
