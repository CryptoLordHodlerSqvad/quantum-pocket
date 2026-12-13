import { answerOf } from '../chapters/characters.js';

export const CHARACTERS_KEY = 'quantum-pocket.characters';

function readAnswers(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(CHARACTERS_KEY));
    const isObject = parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed);
    return isObject ? parsed : {};
  } catch {
    return {};
  }
}

export function loadAnswer(storage, chapter) {
  if (storage === null || chapter.characters === undefined) return null;
  const id = readAnswers(storage)[chapter.id];
  return answerOf(chapter, id) === null ? null : id;
}

export function saveAnswer(storage, chapter, id) {
  if (storage === null) return;
  const answers = readAnswers(storage);
  if (id === null) delete answers[chapter.id];
  else answers[chapter.id] = id;
  try {
    storage.setItem(CHARACTERS_KEY, JSON.stringify(answers));
  } catch {
    return;
  }
}
