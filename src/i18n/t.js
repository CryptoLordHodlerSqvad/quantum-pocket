export const DEPTHS = ['explorer', 'enthusiast', 'researcher'];

export const PLACEHOLDER = /\{(\w+)\}/g;

function find(dictionary, lang, key, depth, onMissing) {
  const value = dictionary?.[key];
  if (typeof value === 'string') return value;
  if (value !== null && typeof value === 'object' && typeof value[depth] === 'string') {
    return value[depth];
  }
  const suffix = value === undefined ? '' : `:${depth}`;
  onMissing(`missing i18n ${lang}:${key}${suffix}`);
  return undefined;
}

function fill(text, key, params, onMissing) {
  return text.replace(PLACEHOLDER, (match, name) => {
    if (!Object.hasOwn(params, name)) {
      onMissing(`missing param ${name} in ${key}`);
      return match;
    }
    return String(params[name]);
  });
}

export function createTranslator({
  dictionaries,
  lang,
  fallback = 'en',
  onMissing = (message) => console.error(message),
}) {
  return function t(key, { depth = 'explorer', params = {} } = {}) {
    const text =
      find(dictionaries[lang], lang, key, depth, onMissing) ??
      find(dictionaries[fallback], fallback, key, depth, onMissing);
    if (text === undefined) return key;
    return fill(text, key, params, onMissing);
  };
}
