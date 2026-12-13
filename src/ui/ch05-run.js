import { answer, judge, atomTimes, points, SLOW_ATOMS, DEVELOP_MS } from '../chapters/ch05.js';
import { outcomeOf } from '../chapters/outcome.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo } from './chapter-views.js';
import { plateChart, natureView, verdictView } from './ch05-nature.js';

const CHIME_DELAY = 500;

function idleRun() {
  return {
    atoms: [],
    times: [],
    shown: 0,
    clock: 0,
    measured: [],
    upper: 0,
    lower: 0,
    developed: false,
    seen: new Set(),
    paused: false,
    verdict: null,
    chart: null,
    chosen: null,
    ghost: null,
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch05-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

export function createSilverRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  let run = idleRun();
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    const atoms = points(chapter, seed);
    run = {
      ...idleRun(),
      atoms,
      times: atomTimes(atoms.length),
      chart: plateChart({ doc, t, chapter, chosen, ghost }),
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
    const { chart, chosen, ghost, verdict } = run;
    if (!verdict) {
      return natureView({ doc, t, chart, chosen, ghost, count: run.shown, developed: run.developed });
    }
    return verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth });
  }

  function showCount() {
    const node = doc.getElementById('chapter-count');
    if (node) node.textContent = t('ch05.atoms', { params: { count: run.shown } });
  }

  function firstOnTrace(atom) {
    const trace = atom.up ? 'upper' : 'lower';
    if (run.seen.has(trace)) return [];
    run.seen.add(trace);
    return [t(`ch05.phase.${trace}`)];
  }

  function reveal(atom) {
    run.shown += 1;
    run.measured.push(roundTo(atom.y, 4));
    run.chart.addPoint({ x: atom.x, y: atom.y, sigma: 0 });
    if (atom.up) run.upper += 1;
    else run.lower += 1;
    sound.tick(Math.min(1, run.shown / SLOW_ATOMS));
    showCount();
    return firstOnTrace(atom);
  }

  function develop() {
    if (run.developed) return [];
    run.developed = true;
    run.chart.element.classList.add('developed');
    const node = doc.getElementById('chapter-count');
    if (node) node.textContent = t('ch05.developed');
    return [t('ch05.phase.end', { params: { upper: run.upper, lower: run.lower } })];
  }

  function finish() {
    const { holds, worst } = judge(chapter, run.atoms, run.chosen.formula);
    run.verdict = {
      holds,
      count: worst.count,
      upper: worst.upper,
      lower: worst.lower,
      outcome: outcomeOf({
        chapter,
        ghost: run.ghost,
        answer: answer(chapter, run.atoms),
        holdsFor: (h) => judge(chapter, run.atoms, h.formula).holds,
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
    while (run.shown < run.atoms.length && run.times[run.shown] <= run.clock) {
      lines.push(...reveal(run.atoms[run.shown]));
    }
    if (run.shown === run.atoms.length) lines.push(...develop());
    if (lines.length > 0) announce(doc, lines);
    if (run.clock >= run.times.at(-1) + DEVELOP_MS) finish();
  }

  function state() {
    return {
      points: run.shown,
      paused: run.paused,
      measured: [...run.measured],
      verdict: run.verdict,
      atoms: run.shown,
      upper: run.upper,
      lower: run.lower,
      developed: run.developed,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
