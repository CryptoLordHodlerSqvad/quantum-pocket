import { snapshotOf, isFinished } from './progress.js';

export function missingPrerequisites(chapter, progress) {
  return (chapter.prerequisites ?? []).filter((entry) => {
    const snapshot = snapshotOf(progress, entry.chapter);
    return snapshot === null || !isFinished(snapshot);
  });
}
