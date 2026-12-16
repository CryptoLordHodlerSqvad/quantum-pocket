export const PROGRESS_KEY = 'quantum-pocket.progress';
export const PROGRESS_VERSION = 1;
export const STAGES = Object.freeze(['read', 'hypotheses', 'bench', 'predict', 'nature', 'verdict', 'explore', 'history']);

const STEPS = Object.freeze({
  read: 1,
  hypotheses: 1,
  bench: 2,
  predict: 2,
  nature: 2,
  verdict: 2,
  explore: 3,
  history: 3,
});

const EMPTY = Object.freeze({ version: PROGRESS_VERSION, chapter: null, snapshot: null });

const isStrings = (value) => Array.isArray(value) && value.every((item) => typeof item === 'string');

const isNumbers = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && Object.values(value).every(Number.isFinite);

const isBench = (value) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.values(value).every((item) => typeof item === 'string');

export function isSnapshot(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    STAGES.includes(value.stage) &&
    (value.hypothesis === null || typeof value.hypothesis === 'string') &&
    (value.prediction === undefined ||
      value.prediction === null ||
      typeof value.prediction === 'string' ||
      Number.isFinite(value.prediction)) &&
    isStrings(value.tried) &&
    (value.temperature === null || typeof value.temperature === 'number') &&
    isStrings(value.challenges) &&
    (value.bench === undefined || isBench(value.bench)) &&
    (value.finished === undefined || typeof value.finished === 'boolean') &&
    (value.step === undefined || (Number.isInteger(value.step) && value.step >= 0)) &&
    (value.chosen === undefined || isNumbers(value.chosen))
  );
}

const CHAPTER_ID = /^ch\d{2}$/;

const isNotebook = (value) =>
  value !== null && typeof value === 'object' && isStrings(value.found) && isStrings(value.seen);

function parseProgress(raw) {
  const parsed = JSON.parse(raw);
  const valid =
    parsed !== null &&
    typeof parsed === 'object' &&
    parsed.version === PROGRESS_VERSION &&
    typeof parsed.chapter === 'string' &&
    isSnapshot(parsed.snapshot);
  if (!valid) return { ...EMPTY };
  return cleanProgress(parsed);
}

function cleanSnapshot(source) {
  const { stage, hypothesis, tried, temperature, challenges } = source;
  const snapshot = { stage, hypothesis, tried: [...tried], temperature, challenges: [...challenges] };
  if ('prediction' in source) snapshot.prediction = source.prediction;
  if ('bench' in source) snapshot.bench = { ...source.bench };
  if ('finished' in source) snapshot.finished = source.finished;
  if ('step' in source) snapshot.step = source.step;
  if ('chosen' in source) snapshot.chosen = { ...source.chosen };
  return snapshot;
}

const cleanNotebook = (source) => ({ found: [...source.found], seen: [...source.seen] });

function cleanOthers(value, chapter) {
  const others = {};
  if (value === null || typeof value !== 'object') return others;
  for (const [id, entry] of Object.entries(value)) {
    if (!CHAPTER_ID.test(id) || id === chapter || !isSnapshot(entry?.snapshot)) continue;
    others[id] = { snapshot: cleanSnapshot(entry.snapshot) };
    if (isNotebook(entry.notebook)) others[id].notebook = cleanNotebook(entry.notebook);
  }
  return others;
}

export function cleanProgress(parsed) {
  const progress = { version: PROGRESS_VERSION, chapter: parsed.chapter, snapshot: cleanSnapshot(parsed.snapshot) };
  if (isNotebook(parsed.notebook)) progress.notebook = cleanNotebook(parsed.notebook);
  const others = cleanOthers(parsed.others, parsed.chapter);
  if (Object.keys(others).length > 0) progress.others = others;
  return progress;
}

export function loadProgress(storage) {
  try {
    const raw = storage?.getItem(PROGRESS_KEY);
    return raw == null ? { ...EMPTY } : parseProgress(raw);
  } catch {
    return { ...EMPTY };
  }
}

export function snapshotOf(progress, id) {
  return progress.chapter === id ? progress.snapshot : progress.others?.[id]?.snapshot ?? null;
}

export function notebookOf(progress, id) {
  return progress.chapter === id ? progress.notebook : progress.others?.[id]?.notebook;
}

export function withChapter(progress, id, snapshot, notebook) {
  const others = { ...progress.others };
  delete others[id];
  if (progress.chapter !== null && progress.chapter !== id && progress.snapshot !== null) {
    others[progress.chapter] = { snapshot: progress.snapshot };
    if (progress.notebook !== undefined) others[progress.chapter].notebook = progress.notebook;
  }
  const next = { version: PROGRESS_VERSION, chapter: id, snapshot, others };
  if (notebook !== undefined) next.notebook = notebook;
  return next;
}

export function saveProgress(storage, chapter, snapshot, notebook, others) {
  try {
    const payload = { version: PROGRESS_VERSION, chapter, snapshot };
    if (notebook !== undefined) payload.notebook = notebook;
    if (others && Object.keys(others).length > 0) payload.others = others;
    const data = JSON.stringify(payload);
    storage.setItem(PROGRESS_KEY, data);
    return true;
  } catch {
    return false;
  }
}

const LOCKED_STAGES = Object.freeze(['predict', 'nature', 'verdict']);

export function resumeStage(stage, locked = false) {
  if (locked && LOCKED_STAGES.includes(stage)) return 'bench';
  return stage === 'nature' || stage === 'verdict' ? 'predict' : stage;
}

export function stepOf(stage) {
  return STEPS[stage];
}

export const isFinished = (snapshot) => snapshot.finished === true || snapshot.stage === 'history';

export function chapterStatus(snapshot) {
  if (snapshot === null) return 'new';
  if (!isFinished(snapshot)) return 'resume';
  return snapshot.stage === 'explore' || snapshot.stage === 'history' ? 'done' : 'again';
}
