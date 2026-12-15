import { answer, judge } from '../chapters/ch11.js';
import { outcomeOf } from '../chapters/outcome.js';
import { firedAt, SLOW_COUNT, VERDICT_MS } from '../chapters/ch03-pace.js';
import { estimateAt, runPhotons, stepCounts, totals } from '../chapters/ch11-photons.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo } from './chapter-views.js';
import { clicksChart, natureView, traceLines, verdictView } from './ch11-nature.js';
import { setClicks } from './ch11-rows.js';
import { electronPicker } from './ch11-electrons.js';
import { formatTimes } from './predict-axis.js';

export const TICK_D1 = 0.75;
export const TICK_D2 = 0.25;
const CHIME_DELAY = 500;

function idleRun() {
  return {
    photons: [],
    shown: 0,
    clock: 0,
    endClock: null,
    paused: false,
    verdict: null,
    chart: null,
    chosen: null,
    ghost: null,
    electrons: null,
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch11-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

export function createPhotonRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  const lang = doc.documentElement.lang;
  const two = (value) => formatTimes(lang, value, 2);
  let run = idleRun();
  let picker = null;
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    run = {
      ...idleRun(),
      photons: runPhotons(chapter, seed),
      chart: clicksChart({ doc, t, chapter, chosen, ghost }),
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

  function ticksFor(from, target) {
    for (let i = from; i < Math.min(target, SLOW_COUNT); i += 1) {
      sound.tick(run.photons[i].detector === 1 ? TICK_D1 : TICK_D2);
    }
  }

  function endLine(target) {
    const e = estimateAt(chapter, run.photons, target);
    return t('ch11.phase.end', { params: { count: target, v: two(e.V), error: two(e.error) } });
  }

  function reveal(target) {
    const from = run.shown;
    ticksFor(from, target);
    run.shown = target;
    const angle = chapter.experiment.phiDeg;
    const lines = from === 0 ? [t('ch11.phase.start', { params: { angle } })] : [];
    traceLines(run.chart, stepCounts(chapter, run.photons, target));
    const count = doc.getElementById('chapter-count');
    if (count) count.textContent = t('ch11.photons', { params: { count: target } });
    setClicks(doc, t, totals(run.photons, target), run.photons[target - 1].detector);
    if (target === run.photons.length) lines.push(endLine(target));
    return lines;
  }

  function finish() {
    const estimate = estimateAt(chapter, run.photons, run.photons.length);
    const { holds, worst } = judge(chapter, estimate, run.chosen.formula);
    run.verdict = {
      holds,
      V: roundTo(worst.V, 4),
      error: roundTo(worst.error, 4),
      sigmas: roundTo(worst.sigmas, 2),
      outcome: outcomeOf({
        chapter,
        ghost: run.ghost,
        answer: answer(chapter, estimate),
        holdsFor: (h) => judge(chapter, estimate, h.formula).holds,
      }),
    };
    if (holds) {
      run.electrons = chapter.experiment.biprism.frames[0];
      setTimeout(() => sound.chime(), CHIME_DELAY);
    } else {
      sound.thud();
    }
    onDone(run.verdict);
  }

  function advance(ms) {
    if (!running()) return;
    run.clock += ms;
    const target = firedAt(run.clock, run.photons.length);
    const lines = target > run.shown ? reveal(target) : [];
    if (lines.length > 0) announce(doc, lines);
    if (run.shown === run.photons.length) {
      run.endClock ??= run.clock;
      if (run.clock >= run.endClock + VERDICT_MS) finish();
    }
  }

  function pickElectrons(count) {
    run.electrons = count;
    picker.update(count, true);
  }

  function view() {
    const { chart, chosen, ghost, verdict, shown, photons } = run;
    const parts = {
      doc,
      t,
      chapter,
      chart,
      chosen,
      ghost,
      count: shown,
      totals: totals(photons, shown),
    };
    if (!verdict) {
      return natureView({ ...parts, last: photons[shown - 1]?.detector ?? null });
    }
    picker = verdict.holds
      ? electronPicker({ doc, t, chapter, seed, count: run.electrons, onPick: pickElectrons })
      : null;
    return verdictView({ ...parts, verdict, depth, electrons: picker?.element ?? null });
  }

  function state() {
    const { photons, shown, paused, verdict, electrons } = run;
    const e = estimateAt(chapter, photons, shown);
    return {
      points: shown,
      paused,
      measured: stepCounts(chapter, photons, shown).map((s) => s.d1),
      verdict,
      photons: shown,
      totals: totals(photons, shown),
      estimate: e && { V: roundTo(e.V, 4), error: roundTo(e.error, 4) },
      electrons,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
