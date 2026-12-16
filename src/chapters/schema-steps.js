import {
  GRADES,
  at,
  check,
  checkList,
  checkOptional,
  isBoolean,
  isText,
} from './schema-base.js';

export const STEP_ACTS = Object.freeze(['bet', 'choose', 'bench', 'overlay', 'scene', 'paper']);

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isPaper = (value) => isRecord(value) && isBoolean(value.holds);
const isPositive = (value) => Number.isFinite(value) && value > 0;
const isParams = (value) => isRecord(value) && Object.values(value).every(Number.isFinite);
const isOnList = (value) => Array.isArray(value) && value.length > 0;
const isVary = (value) =>
  isRecord(value) &&
  isText(value.param) &&
  isPositive(value.scale) &&
  Array.isArray(value.values) &&
  value.values.length > 0 &&
  value.values.every(isPositive) &&
  (value.labelled === undefined || isBoolean(value.labelled));

const idsOf = (steps) => (Array.isArray(steps) ? steps.map((step) => at(step).id) : []);

function checkLaw(path, node, hypothesisIds) {
  if (node.act === 'scene') {
    return node.law === undefined ? [] : [`${path}.law: a scene has no law`];
  }
  const isValid = node.act === 'bench' ? (value) => hypothesisIds.includes(value) : isText;
  return check(`${path}.law`, node.law, isValid);
}

function checkExperimentFor(path, act, experiment) {
  return act === 'bet' || act === 'choose' ? check(`${path}.experiment`, experiment, isRecord) : [];
}

function checkPaperFor(path, act, paper) {
  if (act === 'paper') return check(`${path}.paper`, paper, isPaper);
  return paper === undefined ? [] : [`${path}.paper: only a paper step has paper`];
}

function checkVaryFor(path, act, vary) {
  return act === 'choose'
    ? check(`${path}.vary`, vary, isVary)
    : checkOptional(`${path}.vary`, vary, isVary);
}

function checkOn(path, act, on, earlier) {
  if (act !== 'overlay') return [];
  const shape = check(`${path}.on`, on, isOnList);
  if (shape.length > 0) return shape;
  return on
    .filter((id) => !earlier.includes(id))
    .map((id) => `${path}.on: unknown step ${JSON.stringify(id)}`);
}

function checkStep(path, step, hypothesisIds, earlier) {
  const node = at(step);
  return [
    ...check(`${path}.id`, node.id, isText),
    ...check(`${path}.person`, node.person, isText),
    ...check(`${path}.year`, node.year, Number.isInteger),
    ...check(`${path}.act`, node.act, (value) => STEP_ACTS.includes(value)),
    ...checkLaw(path, node, hypothesisIds),
    ...checkExperimentFor(path, node.act, node.experiment),
    ...checkPaperFor(path, node.act, node.paper),
    ...checkVaryFor(path, node.act, node.vary),
    ...checkOn(path, node.act, node.on, earlier),
    ...checkOptional(`${path}.params`, node.params, isParams),
    ...checkOptional(`${path}.today`, node.today, isBoolean),
    ...check(`${path}.source`, node.source, isText),
    ...check(`${path}.grade`, node.grade, (value) => GRADES.includes(value)),
  ];
}

export function checkSteps(steps, hypothesisIds) {
  const ids = idsOf(steps);
  return checkList(
    'steps',
    steps,
    (path, step) => checkStep(path, step, hypothesisIds, ids.slice(0, steps.indexOf(step))),
    1,
  );
}

export function checkStepRef(path, node, steps) {
  if (node.step === undefined) return [];
  const together = node.at === undefined ? [] : [`${path}: step and at together`];
  return [...together, ...check(`${path}.step`, node.step, (value) => idsOf(steps).includes(value))];
}
