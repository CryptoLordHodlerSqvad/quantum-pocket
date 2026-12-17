import { currentEntry, laterControls, isLast, isPast } from '../game/guide.js';
import { element, button } from './view-parts.js';

const TARGET = 'guide-target';
const LATER = 'guide-later';

export function createGuideView({ doc, t, guide, place, reducedMotion, onFinish }) {
  const aside = element(doc, 'aside', 'guide');
  aside.setAttribute('aria-label', t('guide.label'));
  aside.hidden = true;
  const text = element(doc, 'p', 'guide-text');
  text.setAttribute('aria-live', 'polite');
  const ok = button(doc, t('action.gotIt'), () => acknowledge());
  ok.id = 'guide-ok';
  const skip = button(doc, t('action.skipGuide'), () => stop(true));
  skip.id = 'guide-skip';
  aside.append(text, ok, skip);
  doc.body.append(aside);

  const done = new Set();
  let entry = null;
  let running = false;
  let pending = false;

  function shown(selector) {
    return [...doc.querySelectorAll(selector)].filter((node) => !node.closest('[hidden]'));
  }

  function visible(selector) {
    return shown(selector).length > 0;
  }

  function markAll(selector, className) {
    doc.querySelectorAll(selector).forEach((node) => node.classList.add(className));
  }

  function clearMarks() {
    doc.querySelectorAll(`.${TARGET}, .${LATER}`).forEach((node) => node.classList.remove(TARGET, LATER));
  }

  function textOf(current) {
    const params = Object.fromEntries(Object.entries(current.params ?? {}).map(([name, key]) => [name, t(key)]));
    return t(`guide.${current.id}`, { params });
  }

  function overlaps(a, b) {
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  }

  function union(rects) {
    return {
      left: Math.min(...rects.map((rect) => rect.left)),
      right: Math.max(...rects.map((rect) => rect.right)),
      top: Math.min(...rects.map((rect) => rect.top)),
      bottom: Math.max(...rects.map((rect) => rect.bottom)),
    };
  }

  function dock() {
    delete aside.dataset.dock;
    if (entry === null) return;
    const targets = shown(entry.control).map((node) => node.getBoundingClientRect());
    if (targets.length === 0) return;
    const hit = overlaps(union(targets), aside.getBoundingClientRect());
    if (hit) aside.dataset.dock = 'top';
  }

  function reveal(current, changed) {
    markAll(current.control, TARGET);
    for (const selector of laterControls(guide, place(), current)) markAll(selector, LATER);
    text.textContent = textOf(current);
    ok.hidden = current.until !== 'ack';
    aside.hidden = false;
    if (changed) {
      shown(current.control)[0]?.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
    requestAnimationFrame(dock);
  }

  function sync() {
    if (!running) return;
    if (isPast(guide, place())) return stop(true);
    const next = currentEntry(guide, place(), done, visible);
    const changed = next?.id !== entry?.id;
    entry = next;
    clearMarks();
    if (entry === null) aside.hidden = true;
    else reveal(entry, changed);
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      sync();
    });
  }

  function acknowledge() {
    done.add(entry.id);
    sync();
  }

  function stop(finished) {
    if (!running) return;
    running = false;
    entry = null;
    clearMarks();
    aside.hidden = true;
    if (finished) onFinish();
  }

  new MutationObserver((records) => {
    if (records.some((record) => !aside.contains(record.target))) schedule();
  }).observe(doc.body, { childList: true, subtree: true });

  doc.defaultView.addEventListener('resize', () => schedule());

  doc.addEventListener('click', (event) => {
    if (!running || entry?.until !== 'tap' || !event.target.closest(entry.control)) return;
    done.add(entry.id);
    if (isLast(guide, entry)) stop(true);
    else schedule();
  }, { capture: true });

  function start() {
    done.clear();
    running = true;
    sync();
  }

  function state() {
    return { running, entry: entry?.id ?? null };
  }

  return Object.freeze({ start, stop: () => stop(false), state });
}
