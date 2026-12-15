import { STAGES, resumeStage, stepOf } from '../state/progress.js';

export function momentOf(anecdote) {
  return anecdote.at ?? 'history';
}

export function pageId(chapterId, anecdote) {
  return `${chapterId}/${anecdote.id}`;
}

function isUnlockedAt(anecdote, stage, hypothesis) {
  if (momentOf(anecdote) !== stage) return false;
  return stage !== 'verdict' || anecdote.hypothesis === hypothesis;
}

export function unlockedBy(chapter, stage, hypothesis) {
  return chapter.anecdotes
    .filter((anecdote) => isUnlockedAt(anecdote, stage, hypothesis))
    .map((anecdote) => pageId(chapter.id, anecdote));
}

function isPassed(anecdote, snapshot) {
  const current = STAGES.indexOf(resumeStage(snapshot.stage));
  const verdict = STAGES.indexOf('verdict');
  const tried = snapshot.tried ?? [];
  const bench = STAGES.indexOf('bench');
  const moment = STAGES.indexOf(momentOf(anecdote));
  if (moment !== verdict) {
    const benchChosen = typeof snapshot.hypothesis === 'string' && current < bench && moment <= bench;
    return moment < current || (tried.length > 0 && moment < verdict) || benchChosen;
  }
  return tried.includes(anecdote.hypothesis) || (current > verdict && anecdote.hypothesis === snapshot.hypothesis);
}

export function passedBy(chapter, snapshot) {
  return chapter.anecdotes
    .filter((anecdote) => isPassed(anecdote, snapshot))
    .map((anecdote) => pageId(chapter.id, anecdote));
}

export function knownNotebook(saved, chapters) {
  const known = new Set(
    chapters.flatMap((chapter) => chapter.anecdotes.map((anecdote) => pageId(chapter.id, anecdote))),
  );
  const keep = (ids) => [...new Set(ids)].filter((id) => known.has(id));
  return { found: keep(saved.found), seen: keep(saved.seen) };
}

export function createNotebook(saved) {
  const found = [...(saved?.found ?? [])];
  let seen = [...(saved?.seen ?? [])];

  function unlock(ids) {
    const added = [];
    for (const id of ids) {
      if (found.includes(id)) continue;
      found.push(id);
      added.push(id);
    }
    return added;
  }

  function markSeen() {
    seen = [...found];
  }

  function hasNew() {
    return found.some((id) => !seen.includes(id));
  }

  return Object.freeze({
    unlock,
    markSeen,
    has: (id) => found.includes(id),
    hasNew,
    data: () => ({ found: [...found], seen: [...seen] }),
  });
}

export function byPerson(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const { person } = entry.anecdote;
    if (!groups.has(person)) groups.set(person, []);
    groups.get(person).push(entry);
  }
  return [...groups].map(([person, list]) => ({ person, pages: list }));
}

export function pages(chapter, notebook) {
  return chapter.anecdotes.map((anecdote) => {
    const id = pageId(chapter.id, anecdote);
    return {
      id,
      found: notebook.has(id),
      anecdote,
      step: stepOf(momentOf(anecdote)),
    };
  });
}
