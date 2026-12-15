import { splitMarks } from './format.js';

export const TERM_WORD = /^term\.([A-Za-z0-9]+)\.word$/;
export const TERM_TEXT = /^term\.([A-Za-z0-9]+)\.text$/;

export function formsOf(value, lang) {
  return value.split('|').map((form) => form.trim().toLocaleLowerCase(lang));
}

export function termIndex(dictionary, lang) {
  return new Map(
    Object.entries(dictionary).flatMap(([key, value]) => {
      const match = TERM_WORD.exec(key);
      return match && typeof value === 'string'
        ? formsOf(value, lang).map((form) => [form, match[1]])
        : [];
    }),
  );
}

export function termKey(id) {
  return `term.${id}.text`;
}

export function termPieces(text, index, lang) {
  return splitMarks(text).map((segment) => ({
    text: segment.text,
    id: segment.mark ? (index.get(segment.text.toLocaleLowerCase(lang)) ?? null) : null,
  }));
}
