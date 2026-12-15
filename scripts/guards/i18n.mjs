import { DEPTHS, PLACEHOLDER } from '../../src/i18n/t.js';
import { TERM_TEXT } from '../../src/i18n/terms.js';

const YEAR = /\b\d{4}\b/g;
const DIGIT = /\d/;
const MARKUP = /[<>_`]|\*\*/;
const BRACE = /[{}]/;
const FORMULA_KEY = /^ch\d{2}\.formula\./;
const EXEMPTIONS_LABEL = 'data/forbidden-exemptions.json';

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isValue = (value) => typeof value === 'string' || isPlainObject(value);
const issue = (lang, label, reason) => ({ lang, label, reason });
const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;
const placeholdersOf = (text) => [...new Set([...text.matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();
const normalize = (text) =>
  text.replace(/\*/g, '').replace(/[’‘ʼ]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();

function missingKeyIssues(key, dictionaries, langs) {
  return langs
    .filter((lang) => !Object.hasOwn(dictionaries[lang], key))
    .map((lang) => issue(lang, key, 'missing key'));
}

function typeIssues(key, dictionaries, langs) {
  return langs
    .filter((lang) => Object.hasOwn(dictionaries[lang], key) && !isValue(dictionaries[lang][key]))
    .map((lang) => issue(lang, key, 'invalid value type'));
}

function depthIssues(lang, key, value) {
  return [
    ...DEPTHS.filter((depth) => !Object.hasOwn(value, depth)).map((depth) =>
      issue(lang, key, `missing depth ${depth}`),
    ),
    ...DEPTHS.filter((depth) => Object.hasOwn(value, depth) && typeof value[depth] !== 'string').map(
      (depth) => issue(lang, `${key}:${depth}`, 'invalid value type'),
    ),
    ...Object.keys(value)
      .filter((depth) => !DEPTHS.includes(depth))
      .map((depth) => issue(lang, key, `unknown depth ${depth}`)),
  ];
}

function shapeIssues(key, dictionaries, langs) {
  const values = langs
    .filter((lang) => Object.hasOwn(dictionaries[lang], key) && isValue(dictionaries[lang][key]))
    .map((lang) => [lang, dictionaries[lang][key]]);
  if (!values.some(([, value]) => isPlainObject(value))) return [];
  return values.flatMap(([lang, value]) =>
    isPlainObject(value) ? depthIssues(lang, key, value) : [issue(lang, key, 'shape differs')],
  );
}

const PLURAL_FORMS = { one: 'other', other: 'one' };

function pluralPair(key) {
  const form = Object.keys(PLURAL_FORMS).find((name) => key.endsWith(`.${name}`));
  return form === undefined ? null : `${key.slice(0, -form.length)}${PLURAL_FORMS[form]}`;
}

function pluralPairIssues(dictionaries, langs) {
  return langs.flatMap((lang) =>
    Object.keys(dictionaries[lang]).flatMap((key) => {
      const pair = pluralPair(key);
      if (pair === null || Object.hasOwn(dictionaries[lang], pair)) return [];
      return [issue(lang, key, `missing plural pair ${pair}`)];
    }),
  );
}

function capOf(key) {
  if (key.startsWith('action.')) return 'label';
  if (FORMULA_KEY.test(key)) return 'explorer';
  if (TERM_TEXT.test(key)) return 'explorer';
  return 'text';
}

export function textsOf(key, value) {
  if (typeof value === 'string') {
    return [{ label: key, cap: capOf(key), text: value }];
  }
  if (!isPlainObject(value)) return [];
  return DEPTHS.filter((depth) => typeof value[depth] === 'string').map((depth) => ({
    label: `${key}:${depth}`,
    cap: depth,
    text: value[depth],
  }));
}

function textReasons(text, cap, { caps, forbidden, waived }, lang) {
  const words = wordCount(text);
  const bare = text.replace(PLACEHOLDER, '');
  const lower = normalize(text);
  const phrases = forbidden
    .filter((concept) => !waived.has(concept.id))
    .flatMap((concept) => (concept[lang] ?? []).map((phrase) => ({ id: concept.id, phrase })));
  return [
    words > caps[cap] ? `${words} words > ${caps[cap]}` : null,
    ...phrases
      .filter(({ phrase }) => lower.includes(normalize(phrase)))
      .map(({ id, phrase }) => `forbidden phrase "${phrase}" (${id})`),
    DIGIT.test(bare.replace(YEAR, '')) ? 'number outside placeholder' : null,
    BRACE.test(bare) ? 'malformed placeholder' : null,
    (text.split('*').length - 1) % 2 === 1 ? 'unbalanced mark' : null,
    MARKUP.test(text) ? 'markup other than *term*' : null,
  ].filter(Boolean);
}

function textIssues(lang, { label, cap, text }, options) {
  return textReasons(text, cap, options, lang).map((reason) => issue(lang, label, reason));
}

function valueIssues(key, dictionaries, langs, options) {
  const texts = Object.fromEntries(
    langs.map((lang) => [lang, textsOf(key, dictionaries[lang][key])]),
  );
  const labels = [...new Set(Object.values(texts).flat().map((entry) => entry.label))];
  return labels.flatMap((label) => {
    const found = langs
      .map((lang) => [lang, texts[lang].find((entry) => entry.label === label)])
      .filter(([, entry]) => entry);
    const reference = placeholdersOf(found[0][1].text).join();
    return found.flatMap(([lang, entry]) => [
      ...(placeholdersOf(entry.text).join() === reference
        ? []
        : [issue(lang, label, 'placeholders differ')]),
      ...textIssues(lang, entry, options),
    ]);
  });
}

const isValidExemption = (exemption, conceptIds) =>
  conceptIds.has(exemption.concept) &&
  typeof exemption.reason === 'string' &&
  exemption.reason.trim() !== '';

function exemptionIssues(exemptions, conceptIds) {
  return exemptions
    .filter((exemption) => !isValidExemption(exemption, conceptIds))
    .map((exemption) => `${EXEMPTIONS_LABEL}: ${exemption.key}: invalid exemption`);
}

function waivedFor(key, exemptions, conceptIds) {
  return new Set(
    exemptions
      .filter((exemption) => exemption.key === key && isValidExemption(exemption, conceptIds))
      .map((exemption) => exemption.concept),
  );
}

export function checkI18n(family, dictionaries, { caps, forbidden, exemptions = [] }) {
  const langs = Object.keys(dictionaries);
  const keys = [...new Set(langs.flatMap((lang) => Object.keys(dictionaries[lang])))];
  const conceptIds = new Set(forbidden.map((concept) => concept.id));
  const issues = [
    ...keys.flatMap((key) => [
      ...missingKeyIssues(key, dictionaries, langs),
      ...typeIssues(key, dictionaries, langs),
      ...shapeIssues(key, dictionaries, langs),
      ...valueIssues(key, dictionaries, langs, {
        caps,
        forbidden,
        waived: waivedFor(key, exemptions, conceptIds),
      }),
    ]),
    ...pluralPairIssues(dictionaries, langs),
  ]
    .map(({ lang, label, reason }) => `i18n/${family}.${lang}.json: ${label}: ${reason}`);
  return [...issues, ...exemptionIssues(exemptions, conceptIds)];
}
