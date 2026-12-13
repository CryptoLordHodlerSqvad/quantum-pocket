export const REGISTERS = Object.freeze(['reconstructed', 'quoted']);
export const PATH_DATA = /^[MLCQSHVZmlcqshvz0-9 .,-]+$/;

const VIEW_BOX = /^0 0 \d+ \d+$/;
const ANSWER_COUNT = 2;

const at = (value) => (value !== null && typeof value === 'object' ? value : {});
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isExactly = (expected) => (value) => value === expected;

function check(path, value, isValid) {
  if (isValid(value)) return [];
  const reason = value === undefined ? 'missing' : `invalid ${JSON.stringify(value)}`;
  return [`${path}: ${reason}`];
}

function checkKey(path, key, chapterId, dictionaries) {
  if (!isText(key) || !key.startsWith(`${chapterId}.`)) {
    return [`${path}: ${JSON.stringify(key)} must start with ${chapterId}.`];
  }
  return Object.keys(dictionaries)
    .filter((lang) => !Object.hasOwn(at(dictionaries[lang]), key))
    .map((lang) => `${path}: ${key} missing in ${lang}`);
}

function checkLine(path, line, chapterId, dictionaries) {
  const node = at(line);
  return [
    ...checkKey(`${path}.key`, node.key, chapterId, dictionaries),
    ...check(`${path}.register`, node.register, isExactly('reconstructed')),
    ...check(`${path}.source`, node.source, isText),
  ];
}

function checkQuote(path, quote, chapterId, dictionaries) {
  const node = at(quote);
  return [
    ...checkKey(`${path}.key`, node.key, chapterId, dictionaries),
    ...checkKey(`${path}.by`, node.by, chapterId, dictionaries),
    ...check(`${path}.register`, node.register, isExactly('quoted')),
    ...check(`${path}.year`, node.year, Number.isInteger),
    ...check(`${path}.source`, node.source, isText),
  ];
}

function checkReply(path, reply, chapterId, dictionaries) {
  const node = at(reply);
  return [
    ...checkKey(`${path}.key`, node.key, chapterId, dictionaries),
    ...check(`${path}.register`, node.register, isExactly('reconstructed')),
    ...check(`${path}.source`, node.source, isText),
  ];
}

function checkAnswer(path, answer, chapterId, dictionaries) {
  const node = at(answer);
  return [
    ...check(`${path}.id`, node.id, isText),
    ...checkKey(`${path}.key`, node.key, chapterId, dictionaries),
    ...checkReply(`${path}.reply`, node.reply, chapterId, dictionaries),
  ];
}

function checkAnswers(path, answers, chapterId, dictionaries) {
  if (!Array.isArray(answers)) return [`${path}: missing`];
  const count = answers.length === ANSWER_COUNT ? [] : [`${path}: needs exactly ${ANSWER_COUNT}`];
  const ids = answers.map((answer) => at(answer).id);
  const distinct = new Set(ids).size === ids.length ? [] : [`${path}: duplicate id`];
  const entries = answers.flatMap((answer, index) =>
    checkAnswer(`${path}[${index}]`, answer, chapterId, dictionaries),
  );
  return [...count, ...distinct, ...entries];
}

function checkPathData(path, value) {
  return check(path, value, (item) => typeof item === 'string' && PATH_DATA.test(item));
}

function checkPaths(path, paths) {
  if (!Array.isArray(paths) || paths.length === 0) return [`${path}: missing`];
  return paths.flatMap((item, index) => checkPathData(`${path}[${index}]`, item));
}

function checkSketch(path, sketch) {
  const node = at(sketch);
  return [
    ...check(`${path}.viewBox`, node.viewBox, (value) =>
      typeof value === 'string' && VIEW_BOX.test(value),
    ),
    ...checkPaths(`${path}.paths`, node.paths),
  ];
}

export function answerOf(chapter, id) {
  const answers = at(chapter.characters).answers;
  if (!Array.isArray(answers)) return null;
  return answers.find((answer) => at(answer).id === id) ?? null;
}

export function checkCharacters(characters, chapterId, dictionaries) {
  const node = at(characters);
  const path = 'characters';
  return [
    ...check(`${path}.screen`, node.screen, isExactly('hypotheses')),
    ...check(`${path}.speaker`, node.speaker, isText),
    ...checkKey(`${path}.name`, node.name, chapterId, dictionaries),
    ...checkKey(`${path}.portrait`, node.portrait, chapterId, dictionaries),
    ...checkLine(`${path}.line`, node.line, chapterId, dictionaries),
    ...checkQuote(`${path}.quote`, node.quote, chapterId, dictionaries),
    ...checkAnswers(`${path}.answers`, node.answers, chapterId, dictionaries),
    ...checkSketch(`${path}.sketch`, node.sketch),
  ];
}
