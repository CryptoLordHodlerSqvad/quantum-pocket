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
    (value.finished === undefined || typeof value.finished === 'boolean')
  );
}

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

export function cleanProgress(parsed) {
  const { stage, hypothesis, tried, temperature, challenges } = parsed.snapshot;
  const snapshot = { stage, hypothesis, tried: [...tried], temperature, challenges: [...challenges] };
  if ('prediction' in parsed.snapshot) snapshot.prediction = parsed.snapshot.prediction;
  if ('bench' in parsed.snapshot) snapshot.bench = { ...parsed.snapshot.bench };
  if ('finished' in parsed.snapshot) snapshot.finished = parsed.snapshot.finished;
  const progress = { version: PROGRESS_VERSION, chapter: parsed.chapter, snapshot };
  if (isNotebook(parsed.notebook)) {
    progress.notebook = { found: [...parsed.notebook.found], seen: [...parsed.notebook.seen] };
  }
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

export function saveProgress(storage, chapter, snapshot, notebook) {
  try {
    const payload = { version: PROGRESS_VERSION, chapter, snapshot };
    if (notebook !== undefined) payload.notebook = notebook;
    const data = JSON.stringify(payload);
    storage.setItem(PROGRESS_KEY, data);
    return true;
  } catch {
    return false;
  }
}

export function resumeStage(stage) {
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
