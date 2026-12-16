export const HISTORY_LIMIT = 100;

export function startHistory(circuit) {
  return Object.freeze({ past: Object.freeze([]), present: circuit, future: Object.freeze([]) });
}

export function commit(history, next) {
  if (next === history.present) return history;
  const past = [...history.past, history.present].slice(-HISTORY_LIMIT);
  return Object.freeze({ past: Object.freeze(past), present: next, future: Object.freeze([]) });
}

export function canUndo(history) {
  return history.past.length > 0;
}

export function canRedo(history) {
  return history.future.length > 0;
}

export function undo(history) {
  if (!canUndo(history)) return history;
  const previous = history.past[history.past.length - 1];
  return Object.freeze({
    past: Object.freeze(history.past.slice(0, -1)),
    present: previous,
    future: Object.freeze([history.present, ...history.future]),
  });
}

export function redo(history) {
  if (!canRedo(history)) return history;
  const [next, ...future] = history.future;
  return Object.freeze({
    past: Object.freeze([...history.past, history.present]),
    present: next,
    future: Object.freeze(future),
  });
}
