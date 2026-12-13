import { createRun } from './chapter-run.js';
import { createExplore } from './chapter-explore.js';
import { createLightRun } from './ch02-run.js';
import { createPhotoExplore } from './ch02-explore.js';
import { createAxisPredict } from './predict-axis.js';
import { createEnergyPredict } from './ch02-predict.js';
import { createScatterRun } from './ch03-run.js';
import { createScatterExplore } from './ch03-explore.js';
import { createScatterPredict, scatterMark } from './ch03-predict.js';
import { radiationMark, chapterMark } from './chapter-history.js';
import { createSpectrumRun } from './ch04-run.js';
import { createLevelsExplore } from './ch04-explore.js';
import { createLinePredict, lineMark } from './ch04-predict.js';
import { createSilverRun } from './ch05-run.js';
import { createMagnetsExplore } from './ch05-explore.js';
import { createValuePredict } from './value-predict.js';
import { createScanRun } from './ch06-run.js';
import { createComptonExplore } from './ch06-explore.js';
import { createPeakPredict } from './ch06-predict.js';
import { createCollectorRun } from './ch07-run.js';
import { createSlitExplore } from './ch07-explore.js';
import { createOrbitalRun } from './ch08-run.js';
import { createOrbitalExplore } from './ch08-explore.js';
import { countMark } from './ch08-predict.js';
import { createTrackRun } from './ch09-run.js';
import { createTrackExplore } from './ch09-explore.js';
import { createTrackPredict } from './ch09-predict.js';
import { createPairRun } from './ch10-run.js';
import { createBellExplore } from './ch10-explore.js';
import { createPhotonRun } from './ch11-run.js';
import { createInterferometerExplore } from './ch11-explore.js';

const KINDS = Object.freeze({
  radiation: Object.freeze({ createRun, createExplore, createPredict: createAxisPredict, markText: radiationMark }),
  photoelectric: Object.freeze({ createRun: createLightRun, createExplore: createPhotoExplore, createPredict: createEnergyPredict, markText: chapterMark }),
  scattering: Object.freeze({ createRun: createScatterRun, createExplore: createScatterExplore, createPredict: createScatterPredict, markText: scatterMark }),
  hydrogen: Object.freeze({ createRun: createSpectrumRun, createExplore: createLevelsExplore, createPredict: createLinePredict, markText: lineMark }),
  'stern-gerlach': Object.freeze({ createRun: createSilverRun, createExplore: createMagnetsExplore, createPredict: createValuePredict, markText: chapterMark }),
  compton: Object.freeze({ createRun: createScanRun, createExplore: createComptonExplore, createPredict: createPeakPredict, markText: lineMark }),
  waves: Object.freeze({ createRun: createCollectorRun, createExplore: createSlitExplore, createPredict: createValuePredict, markText: lineMark }),
  orbital: Object.freeze({ createRun: createOrbitalRun, createExplore: createOrbitalExplore, createPredict: createValuePredict, markText: countMark }),
  classical: Object.freeze({ createRun: createTrackRun, createExplore: createTrackExplore, createPredict: createTrackPredict, markText: lineMark }),
  bell: Object.freeze({ createRun: createPairRun, createExplore: createBellExplore, createPredict: createValuePredict, markText: lineMark }),
  interferometer: Object.freeze({ createRun: createPhotonRun, createExplore: createInterferometerExplore, createPredict: createValuePredict, markText: lineMark }),
});

export function uiFor(chapter) {
  if (!Object.hasOwn(KINDS, chapter.engine)) {
    throw new RangeError(`no screen for chapter engine: ${chapter.engine}`);
  }
  return KINDS[chapter.engine];
}
