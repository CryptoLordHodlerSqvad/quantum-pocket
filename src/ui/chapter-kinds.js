import { createRun } from './chapter-run.js';
import { createExplore } from './chapter-explore.js';

const KINDS = Object.freeze({
  radiation: Object.freeze({ createRun, createExplore }),
});

export function uiFor(chapter) {
  if (!Object.hasOwn(KINDS, chapter.engine)) {
    throw new RangeError(`no screen for chapter engine: ${chapter.engine}`);
  }
  return KINDS[chapter.engine];
}
