const TOLERANCE = 1e-9;

function numberOutcome(chapter, ghost, answer) {
  const digits = chapter.prediction.axis.decimals ?? 2;
  const round = (v) => Number(v.toFixed(digits));
  const predicted = round(ghost.mark.value);
  const measured = round(answer.value);
  if (answer.error === null) {
    return { kind: 'number', predicted, measured, error: null, within: null, params: answer.params };
  }
  const error = round(answer.error);
  return {
    kind: 'number',
    predicted,
    measured,
    error,
    within: Math.abs(predicted - measured) <= error + TOLERANCE,
    params: answer.params,
  };
}

export function outcomeOf({ chapter, ghost, answer, holdsFor }) {
  if (ghost == null) return { kind: 'unknown' };
  if (!ghost.mark) {
    return { kind: 'choice', hypothesis: ghost.id, agrees: holdsFor(ghost) === true };
  }
  if (!answer) return null;
  return numberOutcome(chapter, ghost, answer);
}
