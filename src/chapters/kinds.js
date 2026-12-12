import { kind as radiation } from './ch01.js';
import { kind as photoelectric } from './ch02.js';

const KINDS = Object.freeze({ radiation, photoelectric });

export function kindOf(chapter) {
  if (!Object.hasOwn(KINDS, chapter.engine)) {
    throw new RangeError(`unknown chapter engine: ${chapter.engine}`);
  }
  return KINDS[chapter.engine];
}
