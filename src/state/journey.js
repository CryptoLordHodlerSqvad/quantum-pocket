import { snapshotOf, notebookOf, isFinished, chapterStatus } from './progress.js';
import { pageId } from '../game/notebook.js';

export const JOURNEY = Object.freeze({ kind: 'journey' });

const isDone = (progress, id) => {
  const snapshot = snapshotOf(progress, id);
  return snapshot !== null && isFinished(snapshot);
};

export function isJourneyEarned(progress, ids) {
  return ids.length > 0 && ids.every((id) => isDone(progress, id));
}

export function journeyForward(progress, ids, id) {
  if (!ids.includes(id)) return null;
  if (isDone(progress, id)) return null;
  return ids.every((other) => other === id || isDone(progress, other)) ? JOURNEY : null;
}

function foundPages(progress, chapters) {
  const found = new Set();
  for (const chapter of chapters) {
    for (const page of notebookOf(progress, chapter.id)?.found ?? []) found.add(page);
  }
  return found;
}

function predictionOf(chapter, snapshot) {
  const value = snapshot?.prediction;
  if (Number.isFinite(value)) return { kind: 'number', value };
  const choice = typeof value === 'string' ? chapter.prediction.choices.find((item) => item.id === value) : undefined;
  if (choice === undefined) return null;
  if (choice.hypothesis === null) return { kind: 'unknown' };
  if (chapterStatus(snapshot) === 'done' && typeof snapshot.hypothesis === 'string') {
    const kind = choice.hypothesis === snapshot.hypothesis ? 'agrees' : 'differs';
    return { kind, choiceKey: choice.key };
  }
  return { kind: 'choice', choiceKey: choice.key };
}

function rowOf(progress, chapter, found) {
  const snapshot = snapshotOf(progress, chapter.id);
  return {
    id: chapter.id,
    year: chapter.year,
    titleKey: chapter.title.key,
    discarded: new Set(snapshot?.tried ?? []).size,
    pages: chapter.anecdotes.filter((anecdote) => found.has(pageId(chapter.id, anecdote))).length,
    prediction: predictionOf(chapter, snapshot),
  };
}

const kindCount = (rows, kind) => rows.filter((row) => row.prediction?.kind === kind).length;

export function journeyOf(progress, chapters) {
  const found = foundPages(progress, chapters);
  const rows = chapters.map((chapter) => rowOf(progress, chapter, found));
  const agrees = kindCount(rows, 'agrees');
  return {
    from: chapters[0].year,
    to: chapters.at(-1).year,
    rows,
    matched: { count: agrees, total: agrees + kindCount(rows, 'differs') },
    pages: {
      count: rows.reduce((sum, row) => sum + row.pages, 0),
      total: chapters.reduce((sum, chapter) => sum + chapter.anecdotes.length, 0),
    },
  };
}
