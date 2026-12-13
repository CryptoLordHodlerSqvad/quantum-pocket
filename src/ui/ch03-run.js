import {
  DEG,
  answer,
  coreAngle,
  isBack,
  judge,
  measuredPoints,
  scatterings,
  total,
} from '../chapters/ch03.js';
import { outcomeOf } from '../chapters/outcome.js';
import { SLOW_COUNT, startPace, stepPace } from '../chapters/ch03-pace.js';
import { createFrameLoop } from './chapter-clock.js';
import { natureView, scatterChart, showCounts, showMeasured, verdictView } from './ch03-nature.js';
import { createTracks } from './ch03-tracks.js';

export const WIDE_DEG = 30;
export const CHIME_DELAY = 500;

function idleRun() {
  return {
    hits: [],
    pace: startPace(),
    chart: null,
    tracks: null,
    chosen: null,
    ghost: null,
    measured: [],
    verdict: null,
    paused: false,
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch03-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

export function createScatterRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  let run = idleRun();
  const loop = createFrameLoop({ step: advance, running });
  const handlers = {
    alpha: fireAlpha,
    wide: (event) => run.tracks.alpha(event.hit.index, event.hit.angle),
    back: backAlpha,
    end: endRun,
    verdict: finish,
  };

  function running() {
    return run.chart !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    run = {
      ...idleRun(),
      hits: scatterings(chapter, seed),
      chart: scatterChart({ doc, t, chapter, chosen, ghost }),
      tracks: createTracks(doc),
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
    const { chart, chosen, ghost, tracks, pace } = run;
    if (run.verdict) {
      return verdictView({ doc, t, chapter, chart, chosen, ghost, tracks, verdict: run.verdict, depth });
    }
    return natureView({
      doc,
      t,
      chapter,
      chart,
      chosen,
      ghost,
      tracks,
      fired: pace.fired,
      back: pace.back,
    });
  }

  function fireAlpha(event) {
    run.tracks.alpha(event.index, coreAngle(chapter, seed, event.index));
    if (event.index < SLOW_COUNT) sound.tick(0);
    return null;
  }

  function backAlpha(event) {
    run.tracks.back(event.hit.index, event.hit.angle);
    sound.tick(1);
    return event.first
      ? t('ch03.phase.first', { params: { angle: Math.round(event.hit.angle / DEG) } })
      : null;
  }

  function endRun() {
    const points = measuredPoints(chapter, run.hits);
    showMeasured(run.chart, points);
    run.measured = points.map((p) => p.count);
    return t('ch03.phase.end', { params: { total: total(chapter), count: run.pace.back } });
  }

  function finish() {
    run.verdict = {
      ...judge(chapter, run.hits, run.chosen.formula),
      outcome: outcomeOf({
        chapter,
        ghost: run.ghost,
        answer: answer(chapter, run.hits),
        holdsFor: (h) => judge(chapter, run.hits, h.formula).holds,
      }),
    };
    if (run.verdict.holds) setTimeout(() => sound.chime(), CHIME_DELAY);
    else sound.thud();
    onDone(run.verdict);
    return null;
  }

  function advance(ms) {
    if (!running()) return;
    const { state, events } = stepPace(run.pace, ms, {
      hits: run.hits,
      total: total(chapter),
      isBack: (hit) => isBack(chapter, hit),
      drawnFrom: WIDE_DEG * DEG,
    });
    run.pace = state;
    const lines = [];
    for (const event of events) {
      const line = handlers[event.type](event);
      if (line) lines.push(line);
    }
    showCounts(doc, t, run.pace.fired, run.pace.back);
    if (lines.length > 0) announce(doc, lines);
  }

  function state() {
    return {
      points: run.pace.fired,
      paused: run.paused,
      measured: [...run.measured],
      verdict: run.verdict,
      back: run.pace.back,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
