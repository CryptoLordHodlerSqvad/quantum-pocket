const TWO_PI = 2 * Math.PI;

function assertVisibility(visibility) {
  if (!(Number.isFinite(visibility) && visibility >= 0 && visibility <= 1)) {
    throw new RangeError(`visibility must be in [0, 1], got ${visibility}`);
  }
}

function assertFringes(positions, perFringe) {
  if (!Number.isInteger(perFringe) || perFringe < 3) throw new RangeError(`perFringe must be an integer >= 3, got ${perFringe}`);
  if (!Number.isInteger(positions) || positions < 1 || positions % perFringe !== 0) {
    throw new RangeError(`positions must be a positive multiple of perFringe ${perFringe}, got ${positions}`);
  }
}

function assertGrains(grains) {
  if (!Number.isInteger(grains) || grains < 0) throw new RangeError(`grains must be a non-negative integer, got ${grains}`);
}

function cumulativeOf(probabilities) {
  let sum = 0;
  return probabilities.map((p) => {
    sum += p;
    return sum;
  });
}

function landingPosition(cumulative, u) {
  const last = cumulative.length - 1;
  let k = 0;
  while (k < last && cumulative[k] <= u) k += 1;
  return k;
}

/** Probability that one grain lands at position k = 0..positions-1 of a plate, intensity 1 + V cos(2 pi k / perFringe) (frozen array). */
export function plateProbabilities(visibility, positions, perFringe) {
  assertVisibility(visibility);
  assertFringes(positions, perFringe);
  const p = [];
  for (let k = 0; k < positions; k += 1) {
    p.push((1 + visibility * Math.cos((TWO_PI * k) / perFringe)) / positions);
  }
  return Object.freeze(p);
}

/** Grain i draws its landing position from stream.event(i); returns the grain count per position (frozen array). */
export function plateGrains(visibility, positions, perFringe, grains, stream) {
  assertGrains(grains);
  const cumulative = cumulativeOf(plateProbabilities(visibility, positions, perFringe));
  const counts = new Array(positions).fill(0);
  for (let i = 0; i < grains; i += 1) {
    counts[landingPosition(cumulative, stream.event(i).next())] += 1;
  }
  return Object.freeze(counts);
}

/** Least-squares visibility V and its error from grain counts, { V: null, error: null } when there are no grains. */
export function plateVisibility(counts, perFringe) {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return Object.freeze({ V: null, error: null });
  let weighted = 0;
  counts.forEach((count, k) => {
    weighted += count * Math.cos((TWO_PI * k) / perFringe);
  });
  const V = (2 * weighted) / total;
  const error = Math.sqrt(Math.max(0, 2 - V * V) / total);
  return Object.freeze({ V, error });
}
