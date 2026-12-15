import { splitMarks } from '../../src/i18n/format.js';
import { formsOf, TERM_TEXT, TERM_WORD, termIndex } from '../../src/i18n/terms.js';
import { textsOf } from './i18n.mjs';

const NO_MARK_PREFIXES = ['action.', 'term.'];

function termIds(glossary, pattern) {
  return Object.entries(glossary).flatMap(([key, value]) => {
    const match = pattern.exec(key);
    return match && typeof value === 'string' ? [match[1]] : [];
  });
}

function markUses(lang, families) {
  return [...families].flatMap(([family, dictionaries]) =>
    Object.entries(dictionaries[lang] ?? {}).flatMap(([key, value]) =>
      textsOf(key, value).map(({ label, text }) => ({
        family,
        key,
        label,
        marks: splitMarks(text)
          .filter((segment) => segment.mark)
          .map((segment) => segment.text),
      })),
    ),
  );
}

function useIssues({ family, key, label, marks }, index, lang) {
  if (marks.length === 0) return [];
  const where = `i18n/${family}.${lang}.json: `;
  if (NO_MARK_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    return [`${where}${key}: mark not allowed here`];
  }
  return marks
    .filter((mark) => !index.has(mark.toLocaleLowerCase(lang)))
    .map((mark) => `${where}${label}: no definition for "${mark}"`);
}

function pairIssues(file, glossary) {
  const words = termIds(glossary, TERM_WORD);
  const texts = termIds(glossary, TERM_TEXT);
  return [
    ...words.filter((id) => !texts.includes(id)),
    ...texts.filter((id) => !words.includes(id)),
  ].map((id) => `${file}: term.${id}: word and text go together`);
}

function duplicateWordIssues(file, glossary, lang) {
  const ids = termIds(glossary, TERM_WORD);
  const formsById = (id) => formsOf(glossary[`term.${id}.word`], lang);
  return ids.flatMap((id, i) => {
    const forms = formsById(id);
    const earlier = ids
      .slice(0, i)
      .find((other) => formsById(other).some((form) => forms.includes(form)));
    return earlier === undefined ? [] : [`${file}: term.${id}: same word as term.${earlier}`];
  });
}

function checkLanguage(lang, families, glossary) {
  const file = `i18n/terms.${lang}.json`;
  const index = termIndex(glossary, lang);
  const uses = markUses(lang, families);
  const marked = new Set(
    uses
      .flatMap(({ marks }) => marks.map((mark) => index.get(mark.toLocaleLowerCase(lang))))
      .filter((id) => id !== undefined),
  );
  return [
    ...uses.flatMap((use) => useIssues(use, index, lang)),
    ...pairIssues(file, glossary),
    ...[...index.values()]
      .filter((id) => !marked.has(id))
      .map((id) => `${file}: term.${id}: definition never marked`),
    ...duplicateWordIssues(file, glossary, lang),
  ];
}

export function checkTerms(families) {
  const glossaries = families.get('terms') ?? {};
  const langs = families.has('terms')
    ? Object.keys(glossaries)
    : [...new Set([...families.values()].flatMap((dictionaries) => Object.keys(dictionaries)))];
  return langs.flatMap((lang) => checkLanguage(lang, families, glossaries[lang] ?? {}));
}
