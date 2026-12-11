import { element, button } from './chapter-views.js';
import { chapterStatus, stepOf } from '../state/progress.js';
import { STEP_TOTAL } from './chapter-header.js';

function textNode(doc, tag, className, text) {
  const node = element(doc, tag, null, className);
  node.textContent = text;
  return node;
}

function stateOf(t, snapshot) {
  if (snapshot === null) {
    return { status: 'new', text: t('timeline.new', { params: { total: STEP_TOTAL } }), done: 0, current: -1 };
  }
  const status = chapterStatus(snapshot);
  if (status === 'done') {
    return { status, text: t('timeline.done'), done: STEP_TOTAL, current: -1 };
  }
  const n = stepOf(snapshot.stage);
  const name = t(`chapter.step${n}`);
  if (status === 'again') {
    return {
      status,
      text: t('timeline.again', { params: { n, total: STEP_TOTAL, name } }),
      done: STEP_TOTAL,
      current: -1,
    };
  }
  return {
    status: 'resume',
    text: t('timeline.at', { params: { n, total: STEP_TOTAL, name } }),
    done: n - 1,
    current: n - 1,
  };
}

export function createTimeline({ doc, t, chapter, onOpen }) {
  const root = element(doc, 'div', 'timeline', 'timeline');
  const year = textNode(doc, 'p', 'timeline-year', String(chapter.year));
  const card = button(doc, '', onOpen);
  card.id = 'chapter-entry';
  card.className = 'timeline-card';
  const status = textNode(doc, 'span', 'timeline-status', '');
  const steps = element(doc, 'span', null, 'timeline-steps');
  steps.setAttribute('aria-hidden', 'true');
  const segments = Array.from({ length: STEP_TOTAL }, () => textNode(doc, 'span', 'timeline-step', ''));
  steps.append(...segments);
  card.append(
    textNode(doc, 'span', 'timeline-title', t(chapter.title.key)),
    textNode(doc, 'span', 'timeline-question', t(chapter.problem.key)),
    status,
    steps,
  );
  root.append(year, card, textNode(doc, 'p', 'timeline-next', t('chapter.comingSoon')));

  const timeline = {
    element: root,
    update(snapshot) {
      const state = stateOf(t, snapshot);
      card.dataset.status = state.status;
      status.textContent = state.text;
      segments.forEach((segment, i) => {
        const classes = ['timeline-step'];
        if (i < state.done) classes.push('done');
        if (i === state.current) classes.push('current');
        segment.className = classes.join(' ');
      });
    },
  };
  timeline.update(null);
  return timeline;
}
