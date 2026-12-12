import { schedule } from '../chapters/ch02.js';
import { kindOf } from '../chapters/kinds.js';
import { createFrameLoop } from './chapter-clock.js';
import { roundTo } from './chapter-views.js';
import { lightChart, lightRow, showLight, natureView, verdictView } from './ch02-nature.js';

const CHIME_DELAY = 500;
const ELECTRONS_FULL = 10;

function idleRun() {
  return {
    points: [],
    events: [],
    next: 0,
    clock: 0,
    shown: 0,
    measured: [],
    paused: false,
    verdict: null,
    chart: null,
    chosen: null,
    ghost: null,
    light: null,
    count: 0,
  };
}

function setLive(doc, text) {
  const live = doc.getElementById('ch02-live');
  if (live) live.textContent = text;
}

export function createLightRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  const kind = kindOf(chapter);
  let run = idleRun();
  const loop = createFrameLoop({ step: advance, running });
  const handlers = { light: startLight, electron, end: endLight, verdict: finish };

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    const points = kind.points(chapter, seed);
    run = {
      ...idleRun(),
      points,
      events: schedule(points),
      chart: lightChart({ doc, t, chapter, chosen, ghost }),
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
    const { chart, chosen, ghost } = run;
    if (run.verdict) {
      return verdictView({ doc, t, chapter, chart, chosen, ghost, verdict: run.verdict, depth });
    }
    return natureView({ doc, t, chapter, chart, chosen, ghost, light: run.light, count: run.count });
  }

  function lightName(light) {
    return t(`ch02.light.${light.id}`);
  }

  function startLight(index) {
    const light = run.points[index];
    run.light = light;
    run.count = 0;
    doc.getElementById('chapter-count')?.replaceWith(lightRow(doc, t, light, 0));
    setLive(doc, lightName(light));
  }

  function showCount() {
    const node = doc.getElementById('chapter-count')?.querySelector('.light-count');
    if (!node) return;
    node.textContent = t('ch02.electrons', { params: { count: run.count } });
    node.classList.remove('flash');
    node.classList.add('flash');
  }

  function electron() {
    run.count += 1;
    sound.tick(Math.min(1, run.count / ELECTRONS_FULL));
    showCount();
    if (run.count === 1) {
      setLive(doc, t('ch02.phase.first', { params: { light: lightName(run.light) } }));
    }
  }

  function endLight(index) {
    const point = run.points[index];
    showLight(run.chart, point);
    run.shown += 1;
    run.measured.push(roundTo(point.y, 4));
    if (run.count === 0) {
      setLive(doc, t('ch02.phase.none', { params: { light: lightName(point) } }));
    }
  }

  function finish() {
    const { holds, worst } = kind.judge(chapter, run.points, run.chosen.formula);
    run.verdict = {
      holds,
      light: worst.id,
      count: worst.count,
      seconds: worst.seconds,
      measured: worst.measured,
      predicted: worst.predicted,
    };
    if (holds) setTimeout(() => sound.chime(), CHIME_DELAY);
    else sound.thud();
    onDone(run.verdict);
  }

  function advance(ms) {
    if (!running()) return;
    run.clock += ms;
    while (run.next < run.events.length && run.events[run.next].at <= run.clock) {
      const event = run.events[run.next];
      run.next += 1;
      handlers[event.type](event.index);
    }
  }

  function state() {
    return {
      points: run.shown,
      paused: run.paused,
      measured: [...run.measured],
      verdict: run.verdict,
      light: run.light?.id ?? null,
      electrons: run.count,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
