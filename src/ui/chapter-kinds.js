import { createRun } from './chapter-run.js';
import { createExplore } from './chapter-explore.js';
import { createLightRun } from './ch02-run.js';
import { createPhotoExplore } from './ch02-explore.js';
import { createAxisPredict } from './predict-axis.js';
import { createEnergyPredict } from './ch02-predict.js';

const KINDS = Object.freeze({
  radiation: Object.freeze({ createRun, createExplore, createPredict: createAxisPredict }),
  photoelectric: Object.freeze({ createRun: createLightRun, createExplore: createPhotoExplore, createPredict: createEnergyPredict }),
});

export function uiFor(chapter) {
  if (!Object.hasOwn(KINDS, chapter.engine)) {
    throw new RangeError(`no screen for chapter engine: ${chapter.engine}`);
  }
  return KINDS[chapter.engine];
}
