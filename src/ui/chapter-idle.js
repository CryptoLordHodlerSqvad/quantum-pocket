import { createIdleTimer } from './idle-timer.js';
import { isManualTime } from './chapter-clock.js';

const ACTIVITY = ['pointerdown', 'keydown', 'scroll'];

export function createChapterIdle({ doc, section, bench, aid, paused, makeTimer = createIdleTimer }) {
  let stage = null;
  let shown = false;
  let detach = null;
  const timer = makeTimer({ onIdle, manual: isManualTime });

  function onIdle() {
    if (paused() || doc.hidden) {
      timer.arm();
      return;
    }
    if (stage === 'bench') {
      bench.setIdle(true);
      shown = true;
      timer.arm();
    } else if (aid.wake()) {
      shown = true;
    }
  }

  function onActivity() {
    if (stage === 'bench' && shown) {
      bench.setIdle(false);
      shown = false;
    }
    if (stage === 'bench' || !shown) timer.arm();
  }

  function onVisibility() {
    if (doc.hidden) timer.stop();
    else timer.arm();
  }

  function listen() {
    const controller = new AbortController();
    const { signal } = controller;
    for (const type of ACTIVITY) section.addEventListener(type, onActivity, { signal, capture: true });
    doc.addEventListener('visibilitychange', onVisibility, { signal });
    detach = () => controller.abort();
  }

  function enter(next) {
    detach?.();
    detach = null;
    if (stage === 'bench' && shown) bench.setIdle(false);
    if (stage === 'hypotheses') aid.sleep();
    shown = false;
    stage = next;
    if (next !== 'bench' && next !== 'hypotheses') {
      timer.stop();
      return;
    }
    listen();
    timer.arm();
  }

  return Object.freeze({ enter, advance: (ms) => timer.advance(ms), state: () => shown });
}
