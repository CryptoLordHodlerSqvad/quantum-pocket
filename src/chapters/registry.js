import { SUPPORTED } from '../i18n/lang.js';
import { loadJson } from '../i18n/load.js';
import { loadChapter } from './loader.js';

const CHAPTER_ID = /^ch\d{2}$/;

function fail(problem) {
  throw new Error(`invalid chapter registry: ${problem}`);
}

function checkEntry(entry, index) {
  if (typeof entry !== 'object' || entry === null) fail(`entry ${index} type ${typeof entry}`);
  if (!CHAPTER_ID.test(entry.id)) fail(`entry ${index} id ${JSON.stringify(entry.id)}`);
  if ('coming' in entry && typeof entry.coming !== 'boolean') {
    fail(`entry ${entry.id} coming ${JSON.stringify(entry.coming)}`);
  }
}

export function readRegistry(index) {
  if (typeof index !== 'object' || index === null || !Array.isArray(index.chapters)) {
    fail(`chapters type ${typeof index?.chapters}`);
  }
  const seen = new Set();
  const registry = index.chapters.map((entry, position) => {
    checkEntry(entry, position);
    if (seen.has(entry.id)) fail(`duplicate id ${entry.id}`);
    seen.add(entry.id);
    return { id: entry.id, coming: entry.coming === true };
  });
  if (registry.every((entry) => entry.coming)) fail(`${registry.length} entries, none playable`);
  return registry;
}

function loadEntry(entry, fetchFn) {
  if (entry.coming) return Promise.resolve({ id: entry.id, coming: true });
  return loadChapter(entry.id, fetchFn).then((loaded) => ({ id: entry.id, coming: false, ...loaded }));
}

export async function loadRegistry(fetchFn = fetch) {
  const index = await loadJson(new URL('../../data/chapters/index.json', import.meta.url), fetchFn);
  return Promise.all(readRegistry(index).map((entry) => loadEntry(entry, fetchFn)));
}

export function forwardOf(registry, id) {
  const index = registry.findIndex((entry) => entry.id === id);
  const next = registry[index + 1];
  if (index === -1) return Object.freeze({ kind: 'coming' });
  if (!next) return Object.freeze({ kind: 'end' });
  if (next.coming) return Object.freeze({ kind: 'coming' });
  return Object.freeze({ kind: 'open', id: next.id });
}

export function mergeDictionaries(ui, registry) {
  const playable = registry.filter((entry) => !entry.coming);
  return Object.fromEntries(
    SUPPORTED.map((lang) => [
      lang,
      Object.assign({}, ui[lang], ...playable.map((entry) => entry.dictionaries[lang])),
    ]),
  );
}
