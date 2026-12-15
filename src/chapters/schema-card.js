import { at, check, checkList, isText } from './schema.js';

const SYMBOL_ID = /^[A-Za-z]+$/;

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function checkSymbol(path, entry) {
  const node = at(entry);
  return [
    ...check(`${path}.symbol`, node.symbol, isText),
    ...check(`${path}.id`, node.id, (value) => isText(value) && SYMBOL_ID.test(value)),
  ];
}

function checkReference(path, source) {
  const node = at(source);
  return [
    ...check(`${path}.authors`, node.authors, isText),
    ...check(`${path}.journal`, node.journal, isText),
    ...check(`${path}.volume`, node.volume, isText),
    ...check(`${path}.pages`, node.pages, isText),
    ...check(`${path}.year`, node.year, Number.isInteger),
  ];
}

function checkFormulaRef(formula, formulaIds) {
  if (!isText(formula)) return [`card.formula: ${JSON.stringify(formula)} invalid`];
  if (formulaIds.includes(formula)) return [];
  return [`card.formula: unknown formula ${JSON.stringify(formula)}`];
}

function cardKeys(card, chapterId) {
  const symbolIds = (Array.isArray(card.symbols) ? card.symbols : [])
    .map((entry) => at(entry).id)
    .filter(isText);
  const keys = [
    `${chapterId}.card.idea`,
    `${chapterId}.card.experiment`,
    ...symbolIds.map((id) => `${chapterId}.card.symbol.${id}`),
  ];
  return isText(card.formula) ? [...keys, `${chapterId}.formula.${card.formula}`] : keys;
}

function checkCardKeys(card, chapterId, dictionaries) {
  return cardKeys(card, chapterId).flatMap((key) =>
    Object.keys(dictionaries)
      .filter((lang) => !Object.hasOwn(at(dictionaries[lang]), key))
      .map((lang) => `card: ${key} missing in ${lang}`),
  );
}

export function checkCard(card, chapterId, formulaIds, dictionaries) {
  if (!isPlainObject(card)) return check('card', card, isPlainObject);
  return [
    ...checkFormulaRef(card.formula, formulaIds),
    ...checkList('card.symbols', card.symbols, checkSymbol, 1),
    ...checkReference('card.experiment', card.experiment),
    ...checkReference('card.source', card.source),
    ...checkCardKeys(card, chapterId, dictionaries),
  ];
}
