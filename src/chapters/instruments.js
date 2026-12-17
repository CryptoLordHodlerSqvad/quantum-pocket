import { isFinished } from '../state/progress.js';

export const INSTRUMENTS = Object.freeze(['qubit', 'lab']);

/**
 * The instrument a chapter introduces, once the player has finished that chapter.
 * Derived from saved progress only: no flag is stored.
 */
export function metInstrument(chapter, snapshot) {
  if (chapter.meets === undefined || snapshot === null) return null;
  return isFinished(snapshot) ? chapter.meets : null;
}
