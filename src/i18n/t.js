export const DEPTHS = ['explorer', 'enthusiast', 'researcher'];

import { formatNumber, pluralKey } from './format.js';

export const PLACEHOLDER = /\{(\w+)\}/g;

function resolveKey(dictionary, lang, key, count) {
  const isPlural =
    typeof count === 'number' &&
    dictionary?.[key] === undefined &&
    dictionary?.[`${key}.other`] !== undefined;
  return isPlural ? pluralKey(lang, key, count) : key;
}

function depthChain(depth) {
  const index = DEPTHS.indexOf(depth);
  return [depth, ...DEPTHS.slice(0, Math.max(index, 0)).reverse()];
}

function find(dictionary, lang, key, depth, onMissing) {
  const value = dictionary?.[key];
  if (typeof value === 'string') return { text: value, lang };
  if (value === null || typeof value !== 'object') {
    const suffix = value === undefined ? '' : `:${depth}`;
    onMissing(`missing i18n ${lang}:${key}${suffix}`);
    return undefined;
  }
  const chain = depthChain(depth);
  const found = chain.find((level) => typeof value[level] === 'string');
  if (found !== depth) onMissing(`missing i18n ${lang}:${key}:${depth}`);
  return found === undefined ? undefined : { text: value[found], lang };
}

function paramText(lang, value) {
  return typeof value === 'number' ? formatNumber(lang, value) : String(value);
}

function fill(hit, key, params, onMissing) {
  return hit.text.replace(PLACEHOLDER, (match, name) => {
    if (!Object.hasOwn(params, name)) {
      onMissing(`missing param ${name} in ${key}`);
      return match;
    }
    return paramText(hit.lang, params[name]);
  });
}

export function createTranslator({
  dictionaries,
  lang,
  fallback = 'en',
  onMissing = (message) => console.error(message),
}) {
  function lookup(key, { depth = 'explorer', params = {} } = {}) {
    const count = params.count;
    const langKey = resolveKey(dictionaries[lang], lang, key, count);
    const fallbackKey = resolveKey(dictionaries[fallback], fallback, key, count);
    const hit =
      find(dictionaries[lang], lang, langKey, depth, onMissing) ??
      find(dictionaries[fallback], fallback, fallbackKey, depth, onMissing);
    if (hit === undefined) return { text: key, lang };
    return { text: fill(hit, key, params, onMissing), lang: hit.lang };
  }

  const t = (key, options) => lookup(key, options).text;
  t.lookup = lookup;
  return t;
}
