const FIELDS = ['stage', 'step', 'phase'];

function actualOf(place) {
  return { stage: place.stage, step: place.steps?.id, phase: place.steps?.phase };
}

export function matches(entry, place) {
  const actual = actualOf(place);
  return entry.screen === place.screen
    && FIELDS.every((field) => entry[field] === undefined || entry[field] === actual[field]);
}

export function currentEntry(guide, place, done, present) {
  if (place.screen === 'chapter' && place.chapter !== guide.chapter) return null;
  return guide.entries.find((entry) => !done.has(entry.id) && matches(entry, place) && present(entry.control)) ?? null;
}

export function laterControls(guide, place, entry) {
  const index = guide.entries.indexOf(entry);
  return guide.entries.slice(index + 1).filter((later) => matches(later, place)).map((later) => later.control);
}

export function isLast(guide, entry) {
  return guide.entries.at(-1) === entry;
}

export function isPast(guide, place) {
  const last = guide.entries.at(-1);
  return place.screen === 'chapter' && place.chapter === guide.chapter && Boolean(place.steps) && place.steps.id !== last.step;
}
