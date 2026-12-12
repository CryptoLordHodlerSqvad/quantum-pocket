import { createRun } from './chapter-run.js';
import { createExplore } from './chapter-explore.js';
import { createLightRun } from './ch02-run.js';
import { createPhotoExplore } from './ch02-explore.js';

const KINDS = Object.freeze({
  radiation: Object.freeze({ createRun, createExplore }),
  photoelectric: Object.freeze({ createRun: createLightRun, createExplore: createPhotoExplore }),
});

export function uiFor(chapter) {
  if (!Object.hasOwn(KINDS, chapter.engine)) {
    throw new RangeError(`no screen for chapter engine: ${chapter.engine}`);
  }
  return KINDS[chapter.engine];
}
