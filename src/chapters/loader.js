import { SUPPORTED } from '../i18n/lang.js';
import { loadJson } from '../i18n/load.js';
import { validateChapter } from './schema.js';

const CHAPTER_ID = /^ch\d{2}$/;

export async function loadChapter(id, fetchFn = fetch) {
  if (!CHAPTER_ID.test(id)) throw new RangeError(`invalid chapter id ${JSON.stringify(id)}`);
  const [chapter, ...texts] = await Promise.all([
    loadJson(new URL(`../../data/chapters/${id}.json`, import.meta.url), fetchFn),
    ...SUPPORTED.map((lang) =>
      loadJson(new URL(`../../i18n/${id}.${lang}.json`, import.meta.url), fetchFn),
    ),
  ]);
  const dictionaries = Object.fromEntries(SUPPORTED.map((lang, index) => [lang, texts[index]]));
  const problems = validateChapter(chapter, dictionaries);
  if (problems.length > 0) throw new Error(`invalid chapter ${id}: ${problems.join('; ')}`);
  return { chapter, dictionaries };
}
