import { answer, judge, measurements } from '../chapters/ch09.js';
import { outcomeOf } from '../chapters/outcome.js';
import { droplets } from '../chapters/ch09-track.js';
import { VERDICT_MS } from '../chapters/ch04.js';
import { createFrameLoop } from './chapter-clock.js';
import { element, roundTo } from './chapter-views.js';
import { natureView, photoChamber, readingText, verdictView } from './ch09-nature.js';

const STEPS = 4;
const CHIME_DELAY = 500;

function idleRun() {
  return {
    step: 0,
    clock: 0,
    shown: [],
    paused: false,
    verdict: null,
    chamber: null,
    chosen: null,
    ghost: null,
  };
}

function announce(doc, lines) {
  const live = doc.getElementById('ch09-live');
  live?.replaceChildren(
    ...lines.map((line) => {
      const node = doc.createElement('p');
      node.textContent = line;
      return node;
    }),
  );
}

function addReading(doc, item, text) {
  const list = doc.getElementById('ch09-readings');
  if (!list) return;
  const li = element(doc, 'li');
  li.setAttribute('data-reading', item.id);
  li.textContent = text;
  list.append(li);
}

function showCount(doc, t, count) {
  const node = doc.getElementById('chapter-count');
  if (node) node.textContent = t('ch09.measured', { params: { count } });
}

export function createTrackRun({ doc, t, chapter, seed, isVisible, onDone, depth, sound }) {
  const times = [0, 1, 2, 3].map((k) => k * chapter.experiment.run.stepMs);
  const all = measurements(chapter);
  let run = idleRun();
  const loop = createFrameLoop({ step: advance, running });

  function running() {
    return run.chamber !== null && run.verdict === null && !run.paused && isVisible();
  }

  function start(chosen, ghost) {
    run = { ...idleRun(), chamber: photoChamber({ doc, chapter, chosen, ghost }), chosen, ghost };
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

  function photo() {
    run.chamber.drops(droplets(chapter, seed));
    return [t('ch09.phase.photo')];
  }

  function measure(step) {
    const item = all[step - 1];
    const lang = doc.documentElement.lang;
    const text = readingText(t, lang, item);
    run.shown.push(item);
    showCount(doc, t, run.shown.length);
    addReading(doc, item, text);
    return [text];
  }

  function reveal(step) {
    sound.tick(step / (STEPS - 1));
    return step === 0 ? photo() : measure(step);
  }

  function finish() {
    const { holds, worst } = judge(chapter, run.shown, run.chosen.id);
    run.verdict = {
      holds,
      ...worst,
      outcome: outcomeOf({
        chapter,
        ghost: run.ghost,
        answer: answer(chapter, run.shown),
        holdsFor: (h) => judge(chapter, run.shown, h.id).holds,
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
    while (run.step < STEPS && times[run.step] <= run.clock) {
      lines.push(...reveal(run.step));
      run.step += 1;
    }
    if (lines.length > 0) announce(doc, lines);
    if (run.clock >= times[STEPS - 1] + VERDICT_MS) finish();
  }

  function view() {
    const { chamber, chosen, ghost, verdict } = run;
    if (!verdict) {
      return natureView({ doc, t, chamber, chosen, ghost, shown: run.shown });
    }
    return verdictView({ doc, t, chapter, chamber, chosen, ghost, verdict, depth });
  }

  function state() {
    return {
      points: run.shown.length,
      paused: run.paused,
      measured: run.shown.map((m) => roundTo(m.value, 4)),
      verdict: run.verdict,
      photo: run.step > 0,
      readings: run.shown.map((m) => m.id),
      drops: run.step > 0 ? droplets(chapter, seed).length : 0,
    };
  }

  return Object.freeze({ start, reset, view, togglePause, advance, running, state });
}
