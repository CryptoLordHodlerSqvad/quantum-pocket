import { photonTimes, VERDICT_MS } from '../chapters/ch04.js';
import { answer, judge, measure, stack } from '../chapters/ch08.js';
import { outcomeOf } from '../chapters/outcome.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';
import { DOT_RADIUS, countText, distanceChart, natureView, verdictView } from './ch08-nature.js';

const CHIME_DELAY = 500;

function idleRun() {
  return {
    radii: [],
    dots: [],
    times: [],
    shown: 0,
    beyond: 0,
    clock: 0,
    measured: [],
    paused: false,
    verdict: null,
    chart: null,
    chosen: null,
    ghost: null,
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch08-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

export function createOrbitalRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  const { radius } = chapter.prediction.axis.params;
  const { max } = chapter.experiment.distance;
  const lang = () => doc.documentElement.lang;
  let run = idleRun();
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    const radii = measure(chapter, seed);
    run = {
      ...idleRun(),
      radii,
      dots: stack(chapter, radii),
      times: photonTimes(radii.length),
      chart: distanceChart({ doc, t, chapter, chosen, ghost }),
      chosen,
      ghost,
    };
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
    const { chart, chosen, ghost, verdict, shown, beyond } = run;
    if (!verdict) {
      return natureView({ doc, t, chapter, chart, chosen, ghost, count: shown, beyond });
    }
    return verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth });
  }

  function showCount() {
    const node = doc.getElementById('chapter-count');
    const { shown, beyond } = run;
    if (node) {
      node.textContent = countText(doc, t, { count: shown, beyond, radius });
    }
  }

  function linesAt(index) {
    const { radii } = run;
    if (index === 0) {
      return [t('ch08.phase.start', { params: { distance: formatTimes(lang(), radii[0], 1) } })];
    }
    if (index === radii.length - 1) {
      const params = { count: radii.length, beyond: run.beyond, radius };
      return [t('ch08.phase.end', { params })];
    }
    return [];
  }

  function reveal(index) {
    const { radii, dots, chart } = run;
    const distance = radii[index];
    sound.tick(Math.min(1, distance / max));
    run.shown += 1;
    if (distance > radius) run.beyond += 1;
    run.measured.push(roundTo(distance, 2));
    if (dots[index] !== null) chart.addPoint({ ...dots[index], r: DOT_RADIUS });
    showCount();
    return linesAt(index);
  }

  function finish() {
    const { holds, worst } = judge(chapter, run.radii, run.chosen.formula);
    run.verdict = {
      holds,
      ...worst,
      outcome: outcomeOf({
        chapter,
        ghost: run.ghost,
        answer: answer(chapter, run.radii),
        holdsFor: (h) => judge(chapter, run.radii, h.formula).holds,
      }),
    };
    if (holds) setTimeout(() => sound.chime(), CHIME_DELAY);
    else sound.thud();
    onDone(run.verdict);
  }

  function advance(ms) {
    if (!running()) return;
    run.clock += ms;
    const lines = [];
    while (run.shown < run.radii.length && run.times[run.shown] <= run.clock) {
      lines.push(...reveal(run.shown));
    }
    if (lines.length > 0) announce(doc, lines);
    if (run.clock >= run.times.at(-1) + VERDICT_MS) finish();
  }

  function state() {
    return {
      points: run.shown,
      paused: run.paused,
      measured: [...run.measured],
      verdict: run.verdict,
      beyond: run.beyond,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
