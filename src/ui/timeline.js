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

export function savedSnapshot(entryId, snapshot, id, others) {
  return entryId === id ? snapshot : (others[entryId]?.snapshot ?? null);
}

export function pickChapter(entries, snapshot, id, others = {}) {
  const statusOf = (entry) => chapterStatus(savedSnapshot(entry.id, snapshot, id, others));
  const own = entries.find((entry) => entry.id === id);
  if (own && ['resume', 'again'].includes(statusOf(own))) return own;
  return entries.find((entry) => statusOf(entry) !== 'done') ?? own ?? entries[0] ?? null;
}

function buildCard(doc, t, entry, id, onOpen) {
  const { chapter } = entry;
  const card = button(doc, '', () => onOpen(entry.id));
  card.id = id;
  card.className = 'timeline-card';
  card.dataset.chapter = entry.id;
  const status = textNode(doc, 'span', 'timeline-status', '');
  const question = textNode(doc, 'span', 'timeline-question', t(chapter.problem.key));
  const steps = element(doc, 'span', null, 'timeline-steps');
  steps.setAttribute('aria-hidden', 'true');
  const segments = Array.from({ length: STEP_TOTAL }, () => textNode(doc, 'span', 'timeline-step', ''));
  steps.append(...segments);
  card.append(textNode(doc, 'span', 'timeline-title', t(chapter.title.key)), question, status, steps);
  return { chapterId: entry.id, card, question, status, segments };
}

function paint(view, state) {
  view.card.dataset.status = state.status;
  view.status.textContent = state.text;
  view.segments.forEach((segment, i) => {
    const classes = ['timeline-step'];
    if (i < state.done) classes.push('done');
    if (i === state.current) classes.push('current');
    segment.className = classes.join(' ');
  });
}

export function createTimeline({ doc, t, chapters, onOpen }) {
  const root = element(doc, 'div', 'timeline', 'timeline');
  const playable = chapters.filter((entry) => !entry.coming);
  const firstPlayableId = playable[0]?.id;
  const views = playable.map((entry, i) =>
    buildCard(doc, t, entry, i === 0 ? 'chapter-entry' : `chapter-entry-${entry.id}`, onOpen),
  );
  const viewOf = new Map(views.map((view) => [view.chapterId, view]));
  root.append(
    ...chapters.flatMap((entry) =>
      entry.coming
        ? [textNode(doc, 'p', 'timeline-next', t('chapter.comingSoon'))]
        : [textNode(doc, 'p', 'timeline-year', String(entry.chapter.year)), viewOf.get(entry.id).card],
    ),
  );

  const timeline = {
    element: root,
    update(snapshot, id = firstPlayableId, others = {}) {
      views.forEach((view) =>
        paint(view, stateOf(t, savedSnapshot(view.chapterId, snapshot, id, others))),
      );
      if (views.length < 2) return;
      const picked = pickChapter(playable, snapshot, id, others).id;
      views.forEach((view, i) => {
        view.card.className = view.chapterId === picked ? 'timeline-card recommended' : 'timeline-card';
        const waiting = i > 0 && views[i - 1].card.dataset.status !== 'done';
        view.question.className = waiting ? 'timeline-question waiting' : 'timeline-question';
      });
    },
  };
  timeline.update(null);
  return timeline;
}
