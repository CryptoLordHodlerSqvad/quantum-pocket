import { answer, judge } from '../chapters/ch10.js';
import { outcomeOf } from '../chapters/outcome.js';
import { SLOW_COUNT, VERDICT_MS, firedAt } from '../chapters/ch03-pace.js';
import {
  checkpointsOf,
  crackAt,
  estimateAt,
  passShares,
  runPairs,
  trace,
} from '../chapters/ch10-pairs.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo } from './chapter-views.js';
import {
  addCheckpoint,
  crackMark,
  estimateLine,
  natureView,
  pairsChart,
  verdictView,
} from './ch10-nature.js';
import { estimateText, setFlashes, sidesText } from './ch10-rows.js';
import { formatTimes } from './predict-axis.js';

const CHIME_DELAY = 500;
const TICK_SAME = 0.75;
const TICK_DIFFERENT = 0.25;

function idleRun() {
  return {
    pairs: [],
    shown: 0,
    clock: 0,
    endClock: null,
    measured: [],
    paused: false,
    verdict: null,
    chart: null,
    chosen: null,
    ghost: null,
    cracked: null,
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch10-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

function setText(doc, id, text) {
  const node = doc.getElementById(id);
  if (node) node.textContent = text;
}

export function createPairRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  const lang = doc.documentElement.lang;
  const two = (value) => formatTimes(lang, value, 2);
  let run = idleRun();
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    run = {
      ...idleRun(),
      pairs: runPairs(chapter, seed),
      chart: pairsChart({ doc, t, chapter, chosen, ghost }),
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

  const estimateOf = (count) => (count === 0 ? null : estimateAt(run.pairs, count));

  function tickFor(from, target) {
    for (let i = from; i < Math.min(target, SLOW_COUNT); i += 1) {
      const { a, b } = run.pairs[i];
      sound.tick(a === b ? TICK_SAME : TICK_DIFFERENT);
    }
  }

  function addNewCheckpoints(from, target) {
    const points = checkpointsOf(chapter, run.pairs, target);
    for (const point of points.filter((p) => p.pairs > from)) {
      addCheckpoint(run.chart, point);
      run.measured.push(roundTo(point.S, 4));
    }
    return points;
  }

  function crackLines(points, target) {
    const n = crackAt(chapter, run.pairs, target);
    if (run.cracked !== null || n === null) return [];
    run.cracked = n;
    crackMark(run.chart, chapter, n);
    const c = points.find((point) => point.pairs === n);
    return [t('ch10.phase.crack', { params: { s: two(c.S), error: two(c.error) } })];
  }

  function endLines(target) {
    if (target !== run.pairs.length) return [];
    const e = estimateAt(run.pairs, target);
    return [t('ch10.phase.end', { params: { count: target, s: two(e.S), error: two(e.error) } })];
  }

  function drawCounts(target) {
    setText(doc, 'chapter-count', t('ch10.pairs', { params: { count: target } }));
    setText(doc, 'ch10-estimate', estimateText(t, lang, estimateOf(target)));
    setText(doc, 'ch10-sides', sidesText(t, lang, passShares(run.pairs, target)));
    setFlashes(doc, run.pairs[target - 1]);
  }

  function reveal(target) {
    const from = run.shown;
    tickFor(from, target);
    run.shown = target;
    const points = addNewCheckpoints(from, target);
    const opening = from === 0 ? [t('ch10.phase.start', { params: chapter.experiment.angles })] : [];
    const lines = [...opening, ...crackLines(points, target), ...endLines(target)];
    estimateLine(run.chart, trace(chapter, run.pairs, target));
    drawCounts(target);
    return lines;
  }

  function finish() {
    const estimate = estimateAt(run.pairs, run.pairs.length);
    const { holds, worst } = judge(chapter, estimate, run.chosen.formula);
    run.verdict = {
      holds,
      S: roundTo(worst.S, 4),
      error: roundTo(worst.error, 4),
      sigmas: roundTo(worst.sigmas, 2),
      outcome: outcomeOf({ chapter, ghost: run.ghost, answer: answer(chapter, estimate), holdsFor: (h) => judge(chapter, estimate, h.formula).holds }),
    };
    if (holds) setTimeout(() => sound.chime(), CHIME_DELAY);
    else sound.thud();
    onDone(run.verdict);
  }

  function advance(ms) {
    if (!running()) return;
    run.clock += ms;
    const target = firedAt(run.clock, run.pairs.length);
    if (target > run.shown) {
      const lines = reveal(target);
      if (lines.length > 0) announce(doc, lines);
    }
    if (run.shown === run.pairs.length) run.endClock ??= run.clock;
    if (run.endClock !== null && run.clock >= run.endClock + VERDICT_MS) finish();
  }

  function view() {
    const { chart, chosen, ghost, verdict, shown, pairs } = run;
    const estimate = estimateOf(shown);
    const shares = passShares(pairs, shown);
    const parts = { doc, t, chapter, chart, chosen, ghost, count: shown, estimate, shares };
    return verdict
      ? verdictView({ ...parts, verdict, depth })
      : natureView({ ...parts, last: pairs[shown - 1] ?? null });
  }

  function state() {
    const estimate = estimateOf(run.shown);
    const shares = passShares(run.pairs, run.shown);
    return {
      points: run.shown,
      paused: run.paused,
      measured: [...run.measured],
      verdict: run.verdict,
      pairs: run.shown,
      estimate: estimate && { S: roundTo(estimate.S, 4), error: roundTo(estimate.error, 4) },
      shares: shares && { left: roundTo(shares.left, 4), right: roundTo(shares.right, 4) },
      cracked: run.cracked,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
