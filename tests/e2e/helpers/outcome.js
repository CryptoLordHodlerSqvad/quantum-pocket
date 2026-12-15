import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';

function readI18n(name, lang) {
  return JSON.parse(readFileSync(new URL(`../../../i18n/${name}.${lang}.json`, import.meta.url), 'utf8'));
}

export async function outcomeTextInPage(page, chapter, depth, outcome) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = { ...readI18n('ui', lang), ...readI18n(chapter.id, lang) };
  return page.evaluate(
    async ({ lang, dictionary, depth, chapter, outcome }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const { outcomeText } = await import(new URL('src/ui/outcome-line.js', document.baseURI).href);
      const translator = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      const t = (key, options) => translator(key, { depth, ...options });
      return outcomeText(t, chapter, outcome, lang);
    },
    { lang, dictionary, depth, chapter, outcome },
  );
}

export async function engineMeasured(page, chapter) {
  return page.evaluate(async (chapter) => {
    const load = (path) => import(new URL(path, document.baseURI).href);
    if (chapter.id === 'ch04') {
      const { HYDROGEN, vacuumWavelengthNm } = await load('src/engine/hydrogen.js');
      return vacuumWavelengthNm(chapter.prediction.axis.next, chapter.experiment.series, HYDROGEN);
    }
    if (chapter.id === 'ch05') {
      const { separationMm } = await load('src/chapters/ch05.js');
      return separationMm(chapter);
    }
    if (chapter.id === 'ch09') return chapter.experiment.trackAboveCm;
    return null;
  }, chapter);
}

export async function expectStampBeforeOutcome(page) {
  const before = await page.evaluate(() => {
    const stamps = document.querySelectorAll('.chapter-stamp');
    const stamp = stamps[stamps.length - 1];
    const outcome = document.querySelector('#chapter-outcome');
    return Boolean(stamp && outcome && stamp.compareDocumentPosition(outcome) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(before).toBe(true);
}
