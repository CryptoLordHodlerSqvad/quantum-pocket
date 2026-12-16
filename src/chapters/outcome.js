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

function withEarlier(outcome, ghost) {
  return ghost.earlier === true ? { ...outcome, earlier: true } : outcome;
}

export function outcomeOf({ chapter, ghost, answer, holdsFor }) {
  if (ghost == null) return { kind: 'unknown' };
  if (!ghost.mark) {
    return withEarlier({ kind: 'choice', hypothesis: ghost.id, agrees: holdsFor(ghost) === true }, ghost);
  }
  if (!answer) return null;
  return withEarlier(numberOutcome(chapter, ghost, answer), ghost);
}
