import { answer, judge, photonTimes, points, SLOW_PHOTONS, VERDICT_MS } from '../chapters/ch04.js';
import { outcomeOf } from '../chapters/outcome.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';
import { plateChart, natureView, verdictView } from './ch04-nature.js';
import { linePicker } from './ch04-lines.js';
import { nextDrawing } from '../chapters/ch04-levels.js';

const CHIME_DELAY = 500;

function idleRun() {
  return {
    photons: [],
    times: [],
    shown: 0,
    clock: 0,
    measured: [],
    seen: new Set(),
    paused: false,
    verdict: null,
    chart: null,
    chosen: null,
    ghost: null,
    picked: { line: null, drawing: null },
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch04-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

export function createSpectrumRun({ doc, t, chapter, visible, seed, isVisible, onDone, depth, sound }) {
  const decimals = chapter.prediction.axis.decimals;
  const lang = () => doc.documentElement.lang;
  let run = idleRun();
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    const photons = points(chapter, seed);
    run = {
      ...idleRun(),
      photons,
      times: photonTimes(photons.length),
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

  function pickerView() {
    const picker = linePicker({
      doc,
      t,
      chapter,
      visible,
      picked: run.picked,
      onPick: (n) => {
        run.picked = nextDrawing(run.picked, n);
        picker.update(run.picked);
      },
    });
    return picker.element;
  }

  function view() {
    const { chart, chosen, ghost, verdict } = run;
    if (!verdict) return natureView({ doc, t, chart, chosen, ghost, count: run.shown, decimals });
    const result = verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth, decimals });
    if (verdict.holds) result.append(pickerView());
    return result;
  }

  function showCount() {
    const node = doc.getElementById('chapter-count');
    if (node) node.textContent = t('ch04.photons', { params: { count: run.shown } });
  }

  function firstOfLine({ n, x }) {
    if (run.seen.has(n)) return [];
    run.seen.add(n);
    return [t('ch04.phase.line', { params: { nm: formatTimes(lang(), x, 1) } })];
  }

  function endOfPlate() {
    if (run.shown < run.photons.length) return [];
    return [t('ch04.phase.end', { params: { count: run.shown, lines: run.seen.size } })];
  }

  function reveal(photon) {
    run.shown += 1;
    run.measured.push(roundTo(photon.x, 2));
    run.chart.addPoint({ x: photon.x, y: photon.y, sigma: 0 });
    sound.tick(Math.min(1, run.shown / SLOW_PHOTONS));
    showCount();
    return [...firstOfLine(photon), ...endOfPlate()];
  }

  function finish() {
    const { holds, worst } = judge(chapter, run.photons, run.chosen.formula);
    run.verdict = {
      holds,
      count: worst.count,
      lines: worst.lines,
      outcome: outcomeOf({
        chapter,
        ghost: run.ghost,
        answer: answer(chapter, run.photons),
        holdsFor: (h) => judge(chapter, run.photons, h.formula).holds,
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
    while (run.shown < run.photons.length && run.times[run.shown] <= run.clock) {
      lines.push(...reveal(run.photons[run.shown]));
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
      photons: run.shown,
      lines: [...run.seen].sort((a, b) => a - b),
      line: run.picked.line,
      drawing: run.picked.drawing,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
