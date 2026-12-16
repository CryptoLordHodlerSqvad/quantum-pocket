import { answer, judge } from '../chapters/ch07.js';
import { outcomeOf } from '../chapters/outcome.js';
import { photonTimes, VERDICT_MS } from '../chapters/ch04.js';
import { readings, runReadings, highest, scanAngles } from '../chapters/ch07-scan.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo } from './chapter-views.js';
import {
  collectorChart,
  natureView,
  scanChart,
  scanItem,
  scanLegend,
  scanLine,
  verdictView,
} from './ch07-nature.js';
import { voltagePicker } from './ch07-voltage.js';

const CHIME_DELAY = 500;

function idleRun() {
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
    wonder: null,
    peak: null,
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch07-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

export function createCollectorRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  const n = scanAngles(chapter).length;
  const voltages = chapter.experiment.run.voltages;
  const [min, max] = chapter.experiment.collectorDeg;
  let run = idleRun();
  let picker = null;
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    const all = runReadings(chapter, seed);
    run = {
      ...idleRun(),
      readings: all,
      times: photonTimes(all.length),
      chart: collectorChart({ doc, t, chapter, chosen, ghost }),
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

  const scanOf = (index) => Math.floor(index / n);
  const started = () => voltages.slice(0, Math.ceil(run.shown / n));
  const current = () => voltages[Math.max(0, scanOf(run.shown - 1))];
  const inScan = () => (run.shown === 0 ? 0 : ((run.shown - 1) % n) + 1);

  function scanLines(s, index) {
    const voltage = voltages[s];
    const i = index % n;
    if (i === 0) {
      doc.getElementById('ch07-scans')?.append(scanItem(doc, t, s, voltage));
      return [t('ch07.phase.start', { params: { voltage, min, max } })];
    }
    if (i === n - 1) {
      const peak = highest(run.readings.slice(s * n, index + 1)).x;
      return [t('ch07.phase.end', { params: { voltage, peak } })];
    }
    return [];
  }

  function reveal(index) {
    const s = scanOf(index);
    const { x, y } = run.readings[index];
    sound.tick((index % n) / (n - 1));
    run.shown += 1;
    run.measured.push(roundTo(y, 4));
    run.chart.addPoint({ x, y, sigma: 0 });
    scanLine(run.chart, s, run.readings.slice(s * n, index + 1));
    const count = doc.getElementById('chapter-count');
    if (count) {
      count.textContent = t('ch07.readings', { params: { count: inScan(), voltage: voltages[s] } });
    }
    return scanLines(s, index);
  }

  function finish() {
    const { holds, worst } = judge(chapter, run.readings, run.chosen.formula);
    const outcome = outcomeOf({ chapter, ghost: run.ghost, answer: answer(chapter, run.readings), holdsFor: (h) => judge(chapter, run.readings, h.formula).holds });
    run.verdict = { holds, peaks: worst.peaks, moved: worst.moved, outcome };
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

  function pickVoltage(voltage) {
    run.wonder = voltage;
    const scan = readings(chapter, seed, voltage);
    const ghost = voltage === chapter.experiment.voltage ? run.ghost : null;
    const next = scanChart({ doc, t, chapter, chosen: run.chosen, ghost, voltage, readings: scan, depth: depth() });
    run.chart.element.replaceWith(next.element);
    run.chart = next;
    doc.getElementById('ch07-scans')?.replaceWith(scanLegend(doc, t, [voltage]));
    run.peak = highest(scan).x;
    picker.update(voltage, run.peak);
  }

  function view() {
    const { chart, chosen, ghost, verdict } = run;
    if (!verdict) {
      return natureView({
        doc,
        t,
        chapter,
        chart,
        chosen,
        ghost,
        voltage: current(),
        count: inScan(),
        scans: started(),
      });
    }
    const voltage = run.wonder ?? chapter.experiment.voltage;
    picker = verdict.holds ? voltagePicker({ doc, t, chapter, voltage, onPick: pickVoltage }) : null;
    const scans = run.wonder === null ? voltages : [run.wonder];
    return verdictView({
      doc,
      t,
      chapter,
      chart,
      chosen,
      ghost,
      verdict,
      depth,
      scans,
      picker: picker?.element ?? null,
    });
  }

  function state() {
    return {
      points: run.shown,
      paused: run.paused,
      measured: [...run.measured],
      verdict: run.verdict,
      readings: run.shown,
      voltage: current(),
      wonder: run.wonder,
      peak: run.peak,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
