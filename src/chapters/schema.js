import { SLOTS } from '../game/bench.js';
import { checkCharacters } from './characters.js';
import { checkCard } from './schema-card.js';

export const GRADES = Object.freeze(['documented', 'told']);
export const VIEWS = Object.freeze(['then', 'today']);
export const ANECDOTE_MOMENTS = Object.freeze(['read', 'bench', 'verdict', 'explore', 'history']);

const CHAPTER_ID = /^ch\d{2}$/;

export const at = (value) => (value !== null && typeof value === 'object' ? value : {});
export const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isBoolean = (value) => typeof value === 'boolean';
const isGrade = (value) => GRADES.includes(value);
const isView = (value) => VIEWS.includes(value);
const isChapterId = (value) => isText(value) && CHAPTER_ID.test(value);
const isSlot = (value) => SLOTS.includes(value);
const isMoment = (value) => ANECDOTE_MOMENTS.includes(value);

export function check(path, value, isValid) {
  if (isValid(value)) return [];
  const reason = value === undefined ? 'missing' : `invalid ${JSON.stringify(value)}`;
  return [`${path}: ${reason}`];
}

function checkOptional(path, value, isValid) {
  return value === undefined ? [] : check(path, value, isValid);
}

function checkItem(path, item) {
  const node = at(item);
  return [
    ...check(`${path}.key`, node.key, isText),
    ...check(`${path}.source`, node.source, isText),
    ...check(`${path}.grade`, node.grade, isGrade),
    ...checkOptional(`${path}.view`, node.view, isView),
    ...checkOptional(`${path}.translation`, node.translation, isBoolean),
  ];
}

function checkAnecdote(hypothesisIds) {
  return (path, item) => {
    const node = at(item);
    const verdict = node.at === 'verdict';
    const hypothesisProblems = verdict
      ? check(`${path}.hypothesis`, node.hypothesis, (value) => hypothesisIds.includes(value))
      : node.hypothesis === undefined ? [] : [`${path}.hypothesis: only with at "verdict"`];
    return [
      ...checkItem(path, item),
      ...check(`${path}.person`, node.person, isText),
      ...checkOptional(`${path}.at`, node.at, isMoment),
      ...hypothesisProblems,
    ];
  };
}

function checkOptionalItem(path, item) {
  return item === undefined ? [] : checkItem(path, item);
}

function checkDuplicateIds(name, list) {
  const ids = list.map((entry) => at(entry).id).filter((id) => id !== undefined);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  return [...new Set(duplicates)].map((id) => `${name}: duplicate id ${JSON.stringify(id)}`);
}

export function checkList(name, value, checkEntry, min) {
  if (!Array.isArray(value)) return [`${name}: missing`];
  const tooFew = value.length < min ? [`${name}: needs at least ${min}`] : [];
  const entries = value.flatMap((entry, index) => checkEntry(`${name}[${index}]`, entry));
  return [...tooFew, ...checkDuplicateIds(name, value), ...entries];
}

function checkInstrument(path, instrument) {
  return [
    ...checkItem(path, instrument),
    ...check(`${path}.right`, at(instrument).right, isBoolean),
    ...check(`${path}.slot`, at(instrument).slot, isSlot),
  ];
}

function checkFormula(path, formula) {
  const node = at(formula);
  return [
    ...check(`${path}.id`, node.id, isText),
    ...check(`${path}.text`, node.text, isText),
    ...check(`${path}.source`, node.source, isText),
    ...check(`${path}.grade`, node.grade, isGrade),
  ];
}

function checkFormulaRef(path, formula, formulaIds) {
  if (formulaIds === null || formulaIds.includes(formula)) return [];
  return [`${path}: unknown formula ${JSON.stringify(formula)}`];
}

function checkHypothesis(formulaIds) {
  return (path, hypothesis) => {
    const node = at(hypothesis);
    return [
      ...checkItem(path, node),
      ...check(`${path}.person`, node.person, isText),
      ...check(`${path}.year`, node.year, Number.isInteger),
      ...check(`${path}.formula`, node.formula, isText),
      ...checkFormulaRef(`${path}.formula`, node.formula, formulaIds),
      ...checkOptionalItem(`${path}.quote`, node.quote),
    ];
  };
}

function checkChoice(hypothesisIds) {
  return (path, choice) => [
    ...check(`${path}.key`, at(choice).key, isText),
    ...check(`${path}.hypothesis`, at(choice).hypothesis, (value) =>
      value === null || hypothesisIds.includes(value),
    ),
  ];
}

function checkPrediction(prediction, hypothesisIds) {
  return checkList(
    'prediction.choices',
    at(prediction).choices,
    checkChoice(hypothesisIds),
    2,
  );
}

function checkExperiment(experiment) {
  const node = at(experiment);
  return [
    ...check('experiment.source', node.source, isText),
    ...check('experiment.grade', node.grade, isGrade),
  ];
}

function listNodes(name, value) {
  return Array.isArray(value) ? value.map((node, index) => [`${name}[${index}]`, node]) : [];
}

function keyedNodes(chapter) {
  const hypotheses = listNodes('hypotheses', chapter.hypotheses);
  const quotes = hypotheses.map(([path, hypothesis]) => [`${path}.quote`, at(hypothesis).quote]);
  return [
    ['title', chapter.title],
    ['intro', chapter.intro],
    ['problem', chapter.problem],
    ...listNodes('instruments', chapter.instruments),
    ...hypotheses,
    ...quotes.filter(([, quote]) => quote !== undefined),
    ...listNodes('anecdotes', chapter.anecdotes),
    ...listNodes('history', chapter.history),
    ...listNodes('prediction.choices', at(chapter.prediction).choices),
  ];
}

function checkKeys(nodes, id, dictionaries) {
  if (!isChapterId(id)) return [];
  return nodes.flatMap(([path, node]) => {
    const key = at(node).key;
    if (!isText(key)) return [];
    if (!key.startsWith(`${id}.`)) return [`${path}.key: ${key} must start with ${id}.`];
    return Object.keys(dictionaries)
      .filter((lang) => !Object.hasOwn(at(dictionaries[lang]), key))
      .map((lang) => `${path}.key: ${key} missing in ${lang}`);
  });
}

export function validateChapter(chapter, dictionaries) {
  const node = at(chapter);
  const hypothesisIds = (Array.isArray(node.hypotheses) ? node.hypotheses : []).map(
    (hypothesis) => at(hypothesis).id,
  );
  const formulaIds = Array.isArray(node.formulas)
    ? node.formulas.map((formula) => at(formula).id)
    : null;
  return [
    ...check('id', node.id, isChapterId),
    ...check('year', node.year, Number.isInteger),
    ...check('engine', node.engine, isText),
    ...checkItem('title', node.title),
    ...checkItem('intro', node.intro),
    ...checkItem('problem', node.problem),
    ...checkList('instruments', node.instruments, checkInstrument, 1),
    ...(node.formulas === undefined ? [] : checkList('formulas', node.formulas, checkFormula, 1)),
    ...checkList('hypotheses', node.hypotheses, checkHypothesis(formulaIds), 2),
    ...checkPrediction(node.prediction, hypothesisIds),
    ...checkExperiment(node.experiment),
    ...checkList('anecdotes', node.anecdotes, checkAnecdote(hypothesisIds), 0),
    ...checkList('history', node.history, checkItem, 0),
    ...(node.characters === undefined ? [] : checkCharacters(node.characters, node.id, dictionaries)),
    ...(node.card === undefined ? [] : checkCard(node.card, node.id, formulaIds ?? [], dictionaries)),
    ...checkKeys(keyedNodes(node), node.id, dictionaries),
  ];
}
