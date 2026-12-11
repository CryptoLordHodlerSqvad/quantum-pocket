import {
  PROGRESS_VERSION,
  STAGES,
  isSnapshot,
  cleanProgress,
  isFinished,
  stepOf,
} from './progress.js';
import { pageId } from '../game/notebook.js';

export const PROGRESS_FILE_GAME = 'quantum-pocket';
export const MAX_PROGRESS_FILE_BYTES = 16384;

const FILE_KEYS = ['game', 'version', 'chapter', 'snapshot', 'notebook'];
const SNAPSHOT_KEYS = [
  'stage',
  'hypothesis',
  'prediction',
  'tried',
  'temperature',
  'challenges',
  'bench',
  'finished',
];
const NOTEBOOK_KEYS = ['found', 'seen'];
const TOTAL_STEPS = Math.max(...STAGES.map(stepOf));

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const hasOnlyKeys = (object, keys) => Object.keys(object).every((key) => keys.includes(key));
const idsOf = (items) => new Set(items.map((item) => item.id));
const allIn = (items, ids) => items.every((item) => ids.has(item));
const isUnique = (items) => new Set(items).size === items.length;
const isVersion = (value) => Number.isInteger(value) && value >= 1;
const isNewer = (value) => Number.isInteger(value) && value > PROGRESS_VERSION;
const inRange = (value, range) => value >= range.min && value <= range.max;

const isSmallText = (text) =>
  typeof text === 'string' && new TextEncoder().encode(text).length <= MAX_PROGRESS_FILE_BYTES;

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function hypothesisOk(snapshot, chapter) {
  return snapshot.hypothesis === null || idsOf(chapter.hypotheses).has(snapshot.hypothesis);
}

function triedOk(snapshot, chapter) {
  return allIn(snapshot.tried, idsOf(chapter.hypotheses)) && isUnique(snapshot.tried);
}

function predictionOk(prediction, chapter) {
  if (prediction === undefined || prediction === null) return true;
  if (typeof prediction === 'string') return idsOf(chapter.prediction.choices).has(prediction);
  return inRange(prediction, chapter.prediction.axis);
}

function temperatureOk(temperature, chapter) {
  return temperature === null || inRange(temperature, chapter.explore);
}

function challengesOk(snapshot, chapter) {
  return (
    allIn(snapshot.challenges, idsOf(chapter.explore.challenges)) && isUnique(snapshot.challenges)
  );
}

function benchOk(bench, chapter) {
  if (bench === undefined) return true;
  const slots = new Set(chapter.instruments.map((instrument) => instrument.slot));
  return (
    Object.keys(bench).every((slot) => slots.has(slot)) &&
    allIn(Object.values(bench), idsOf(chapter.instruments))
  );
}

function snapshotOk(snapshot, chapter) {
  return (
    isPlainObject(snapshot) &&
    hasOnlyKeys(snapshot, SNAPSHOT_KEYS) &&
    isSnapshot(snapshot) &&
    hypothesisOk(snapshot, chapter) &&
    triedOk(snapshot, chapter) &&
    predictionOk(snapshot.prediction, chapter) &&
    temperatureOk(snapshot.temperature, chapter) &&
    challengesOk(snapshot, chapter) &&
    benchOk(snapshot.bench, chapter)
  );
}

function notebookOk(notebook, chapter) {
  if (notebook === undefined) return true;
  if (!isPlainObject(notebook) || !hasOnlyKeys(notebook, NOTEBOOK_KEYS)) return false;
  const anecdotes = new Set(chapter.anecdotes.map((anecdote) => pageId(chapter.id, anecdote)));
  return NOTEBOOK_KEYS.every((key) => {
    const ids = notebook[key];
    return Array.isArray(ids) && isUnique(ids) && allIn(ids, anecdotes);
  });
}

function fileOk(parsed, chapter) {
  return (
    hasOnlyKeys(parsed, FILE_KEYS) &&
    isVersion(parsed.version) &&
    parsed.chapter === chapter.id &&
    snapshotOk(parsed.snapshot, chapter) &&
    notebookOk(parsed.notebook, chapter)
  );
}

export function progressFileText(progress) {
  const file = {
    game: PROGRESS_FILE_GAME,
    version: PROGRESS_VERSION,
    chapter: progress.chapter,
    snapshot: progress.snapshot,
  };
  if (progress.notebook !== undefined) file.notebook = progress.notebook;
  return JSON.stringify(file, null, 2);
}

export function readProgressFile(text, chapter) {
  if (!isSmallText(text)) return { ok: false, reason: 'invalid' };
  const parsed = parseJson(text);
  if (!isPlainObject(parsed) || parsed.game !== PROGRESS_FILE_GAME) {
    return { ok: false, reason: 'invalid' };
  }
  if (isNewer(parsed.version)) return { ok: false, reason: 'newer' };
  if (!fileOk(parsed, chapter)) return { ok: false, reason: 'invalid' };
  return { ok: true, progress: cleanProgress(parsed) };
}

export function progressPlace(snapshot) {
  if (snapshot !== null && isFinished(snapshot)) return { done: true };
  return { done: false, n: snapshot === null ? 1 : stepOf(snapshot.stage), total: TOTAL_STEPS };
}
