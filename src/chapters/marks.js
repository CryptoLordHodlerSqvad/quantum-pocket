export const NEAR_K = 50;

export function markFraction(explore, temperature) {
  const fraction = (temperature - explore.min) / (explore.max - explore.min);
  return Math.min(1, Math.max(0, fraction));
}

export function visibleMarks(marks, done) {
  return marks.filter((mark) => mark.challenge === undefined || done.has(mark.challenge));
}

export function nearMark(marks, temperature, done) {
  let best = null;
  let bestDistance = Infinity;
  for (const mark of visibleMarks(marks, done)) {
    const distance = Math.abs(mark.temperature - temperature);
    if (distance < NEAR_K && distance < bestDistance) {
      best = mark;
      bestDistance = distance;
    }
  }
  return best;
}
