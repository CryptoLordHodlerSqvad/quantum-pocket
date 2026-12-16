const CORRELATION_SLACK = 1e-12;

function inUnitRange(x) {
  return Number.isFinite(x) && x >= 0 && x <= 1;
}

function assertPolarizer(p) {
  if (!inUnitRange(p.parallel) || !inUnitRange(p.perpendicular)) {
    throw new RangeError(`polarizer needs parallel and perpendicular in [0, 1], got ${p.parallel}, ${p.perpendicular}`);
  }
}

function assertCorrelation(e) {
  if (!Number.isFinite(e) || Math.abs(e) > 1 + CORRELATION_SLACK) {
    throw new RangeError(`correlation must be in [-1, 1], got ${e}`);
  }
}

/** Rate of pairs passing both single-channel polarizers over the rate with both removed (Freedman & Clauser 1972, eq. 1a). */
export function singleChannelPassBoth(correlation, first, second) {
  assertCorrelation(correlation);
  assertPolarizer(first);
  assertPolarizer(second);
  const [M1, m1] = [first.parallel, first.perpendicular];
  const [M2, m2] = [second.parallel, second.perpendicular];
  return ((M1 + m1) * (M2 + m2) + correlation * (M1 - m1) * (M2 - m2)) / 4;
}

/** Freedman's delta: |near - far| - 1/4 for two pass-both ratios; every local theory gives delta <= 0. */
export function freedmanDelta(near, far) {
  if (!Number.isFinite(near) || !Number.isFinite(far)) {
    throw new RangeError(`ratios must be finite, got ${near}, ${far}`);
  }
  return Math.abs(near - far) - 0.25;
}

/** Two-channel contrast (parallel - perpendicular) / (parallel + perpendicular), the factor multiplying the correlation. */
export function twoChannelContrast(p) {
  const sum = p.parallel + p.perpendicular;
  if (sum === 0) throw new RangeError('two-channel polarizer passes nothing: parallel + perpendicular is 0');
  return (p.parallel - p.perpendicular) / sum;
}
