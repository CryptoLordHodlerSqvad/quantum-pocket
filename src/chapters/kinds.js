import { kind as radiation } from './ch01.js';
import { kind as photoelectric } from './ch02.js';
import { kind as scattering } from './ch03.js';
import { kind as hydrogen } from './ch04.js';
import { kind as sternGerlach } from './ch05.js';
import { kind as compton } from './ch06.js';
import { kind as waves } from './ch07.js';
import { kind as orbital } from './ch08.js';
import { kind as classical } from './ch09.js';
import { kind as bell } from './ch10.js';
import { kind as interferometer } from './ch11.js';

const KINDS = Object.freeze({
  radiation,
  photoelectric,
  scattering,
  hydrogen,
  'stern-gerlach': sternGerlach,
  compton,
  waves,
  orbital,
  classical,
  bell,
  interferometer,
});

export function kindOf(chapter) {
  if (!Object.hasOwn(KINDS, chapter.engine)) {
    throw new RangeError(`unknown chapter engine: ${chapter.engine}`);
  }
  return KINDS[chapter.engine];
}
