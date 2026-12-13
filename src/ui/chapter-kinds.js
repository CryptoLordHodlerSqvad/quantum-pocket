import { createRun } from './chapter-run.js';
import { createExplore } from './chapter-explore.js';
import { createLightRun } from './ch02-run.js';
import { createPhotoExplore } from './ch02-explore.js';
import { createAxisPredict } from './predict-axis.js';
import { createEnergyPredict } from './ch02-predict.js';
import { createSpectrumRun } from './ch04-run.js';
import { createLevelsExplore } from './ch04-explore.js';
import { createLinePredict } from './ch04-predict.js';

const KINDS = Object.freeze({
  radiation: Object.freeze({ createRun, createExplore, createPredict: createAxisPredict }),
  photoelectric: Object.freeze({ createRun: createLightRun, createExplore: createPhotoExplore, createPredict: createEnergyPredict }),
  hydrogen: Object.freeze({ createRun: createSpectrumRun, createExplore: createLevelsExplore, createPredict: createLinePredict }),
});

export function uiFor(chapter) {
  if (!Object.hasOwn(KINDS, chapter.engine)) {
    throw new RangeError(`no screen for chapter engine: ${chapter.engine}`);
  }
  return KINDS[chapter.engine];
}
