import { photonTimes, VERDICT_MS } from '../chapters/ch04.js';
import { answer, judge, peakOf, points } from '../chapters/ch06.js';
import { outcomeOf } from '../chapters/outcome.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';
import { natureView, scanChart, spectrumChart, verdictView } from './ch06-nature.js';
import { anglePicker } from './ch06-angles.js';

const CHIME_DELAY = 500;

function idleRun(chapter) {
  return {
    readings: [],
    times: [],
    shown: 0,
    clock: 0,
    measured: [],
    paused: false,
    verdict: null,
    chart: null,
    chosen: null,
    ghost: null,
    angle: chapter.prediction.axis.angle,
    peak: null,
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch06-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

export function createScanRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  const decimals = chapter.prediction.axis.decimals;
  const { scan } = chapter.experiment;
  const lang = () => doc.documentElement.lang;
  let run = idleRun(chapter);
  let picker = null;
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    const readings = points(chapter, seed);
    run = {
      ...idleRun(chapter),
      readings,
      times: photonTimes(readings.length),
      chart: spectrumChart({ doc, t, chapter, chosen, ghost }),
      chosen,
      ghost,
    };
    loop.schedule();
  }

  function reset() {
    run = idleRun(chapter);
  }

  function togglePause() {
    run.paused = !run.paused;
    loop.reset();
    loop.schedule();
  }

  function pickAngle(angle) {
    run.angle = angle;
    const readings = points(chapter, seed, angle);
    const next = scanChart({
      doc,
      t,
      chapter,
      chosen: run.chosen,
      ghost: angle === chapter.prediction.axis.angle ? run.ghost : null,
      angle,
      readings,
      depth: depth(),
    });
    run.chart.element.replaceWith(next.element);
    run.chart = next;
    run.peak = peakOf(readings).x;
    picker.update(angle, run.peak);
  }

  function pickerView() {
    picker = anglePicker({ doc, t, chapter, angle: run.angle, onPick: pickAngle });
    return picker.element;
  }

  function view() {
    const { chart, chosen, ghost, verdict } = run;
    if (!verdict) return natureView({ doc, t, chart, chosen, ghost, count: run.shown, decimals });
    const picker = verdict.holds && !chapter.steps ? pickerView() : null;
    return verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth, decimals, angle: run.angle, picker });
  }

  function showCount() {
    const node = doc.getElementById('chapter-count');
    if (node) node.textContent = t('ch06.readings', { params: { count: run.shown } });
  }

  function linesAt(index) {
    if (index === 0) {
      return [t('ch06.phase.start', { params: { angle: run.angle, min: scan.min, max: scan.max } })];
    }
    if (index === run.readings.length - 1) {
      const peak = formatTimes(lang(), peakOf(run.readings).x, 1);
      return [t('ch06.phase.end', { params: { peak } })];
    }
    return [];
  }

  function reveal(index) {
    const { x, y } = run.readings[index];
    sound.tick(index / (run.readings.length - 1));
    run.shown += 1;
    run.measured.push(roundTo(y, 4));
    run.chart.addPoint({ x, y, sigma: 0 });
    showCount();
    return linesAt(index);
  }

  function finish() {
    const { holds, worst } = judge(chapter, run.readings, run.chosen.formula);
    run.verdict = {
      holds,
      peak: worst.peak,
      shift: worst.shift,
      lambda0: worst.lambda0,
      outcome: outcomeOf({
        chapter,
        ghost: run.ghost,
        answer: answer(chapter, run.readings),
        holdsFor: (h) => judge(chapter, run.readings, h.formula).holds,
      }),
    };
    run.peak = worst.peak;
    if (holds) setTimeout(() => sound.chime(), CHIME_DELAY);
    else sound.thud();
    onDone(run.verdict);
  }

  function advance(ms) {
    if (!running()) return;
    run.clock += ms;
    const lines = [];
    while (run.shown < run.readings.length && run.times[run.shown] <= run.clock) {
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
      readings: run.shown,
      angle: run.angle,
      peak: run.peak,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
