import { natureChart, natureView, verdictView, verdictState } from './chapter-result.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo, pointsInto } from './chapter-views.js';
import { measurePoints, judge, answer } from '../chapters/ch01.js';
import { outcomeOf } from '../chapters/outcome.js';

const POINT_INTERVAL = 700;
const CHIME_DELAY = 500;

function idleRun() {
  return {
    points: [],
    clock: 0,
    shown: 0,
    measured: [],
    paused: false,
    verdict: null,
    chart: null,
    chosen: null,
    ghost: null,
  };
}

export function createRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  const { experiment } = chapter;
  const total = experiment.temperatures.length;
  let run = idleRun();
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    run = { ...idleRun(), points: measurePoints(experiment, seed), chosen, ghost };
    run.chart = natureChart({ doc, t, chapter, chosen, ghost });
    loop.schedule();
  }

  function reset() {
    run = idleRun();
  }

  function togglePause() {
    run.paused = !run.paused;
    loop.reset();
    loop.schedule();
  }

  function view() {
    if (run.verdict) {
      return verdictView({ doc, t, chapter, chart: run.chart, chosen: run.chosen, ghost: run.ghost, verdict: run.verdict, depth });
    }
    return natureView({ doc, t, chapter, chart: run.chart, chosen: run.chosen, ghost: run.ghost, shown: run.shown });
  }

  function showPoint(point) {
    sound.tick(run.shown / (total - 1));
    run.chart.addPoint({ x: point.temperature, y: point.value, sigma: point.sigma });
    run.measured.push(roundTo(point.value, 4));
    run.shown += 1;
    pointsInto(doc.getElementById('chapter-count'), t, run.shown, total, true);
  }

  function finish() {
    const { holds, worst } = judge(run.points, run.chosen.formula, experiment);
    run.verdict = {
      ...verdictState({ holds, worst }),
      outcome: outcomeOf({
        chapter,
        ghost: run.ghost,
        answer: answer(chapter, run.points),
        holdsFor: (h) => judge(run.points, h.formula, experiment).holds,
      }),
    };
    playVerdict(holds);
    onDone(run.verdict);
  }

  function playVerdict(holds) {
    if (holds) setTimeout(() => sound.chime(), CHIME_DELAY);
    else sound.thud();
  }

  function advance(ms) {
    if (!running()) return;
    run.clock += ms;
    while (run.shown < total && run.clock >= (run.shown + 1) * POINT_INTERVAL) {
      showPoint(run.points[run.shown]);
    }
    if (run.clock >= (total + 1) * POINT_INTERVAL) finish();
  }

  function state() {
    return { points: run.shown, paused: run.paused, measured: [...run.measured], verdict: run.verdict };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
