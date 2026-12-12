import { ELECTRON_MASS, ELEMENTARY_CHARGE, PLANCK_CONSTANT } from './constants.js';

function assertPositive(values) {
  for (const [name, value] of Object.entries(values)) {
    if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite, got ${value}`);
    if (value <= 0) throw new RangeError(`${name} must be > 0, got ${value}`);
  }
}

function assertIndex(i) {
  if (!Number.isSafeInteger(i) || i < 0) throw new RangeError(`i must be a non-negative safe integer, got ${i}`);
}

/**
 * Non-relativistic de Broglie wavelength of an electron accelerated through the voltage: h / sqrt(2 m e V).
 * @param {number} voltage accelerating potential in volts, > 0
 * @returns {number} metres
 */
export function deBroglieWavelength(voltage) {
  assertPositive({ voltage });
  return PLANCK_CONSTANT / Math.sqrt(2 * ELECTRON_MASS * ELEMENTARY_CHARGE * voltage);
}

/**
 * Voltage at which the de Broglie wavelength equals the crystal spacing: the first-order beam appears above it.
 * @param {number} spacing lattice spacing in metres, > 0
 * @returns {number} volts
 */
export function firstOrderThreshold(spacing) {
  assertPositive({ spacing });
  return PLANCK_CONSTANT ** 2 / (2 * ELECTRON_MASS * ELEMENTARY_CHARGE * spacing ** 2);
}

/**
 * Colatitude of the first-order beam from the incident beam: arcsin(lambda / d) (Bragg-type grating, normal incidence).
 * @param {number} voltage accelerating potential in volts, > 0
 * @param {number} spacing lattice spacing in metres, > 0
 * @returns {number | null} radians, or null when the wavelength exceeds the spacing (no first-order beam)
 */
export function crystalPeakColatitude(voltage, spacing) {
  assertPositive({ voltage, spacing });
  const ratio = deBroglieWavelength(voltage) / spacing;
  return ratio > 1 ? null : Math.asin(ratio);
}

export const FWHM_TO_SIGMA = 1 / (2 * Math.sqrt(2 * Math.LN2));

function assertCollectorInputs(colatitude, voltage, model) {
  if (!(colatitude >= 0 && colatitude <= Math.PI / 2)) {
    throw new RangeError(`colatitude must be in [0, PI/2], got ${colatitude}`);
  }
  if (!Number.isFinite(model.peakToBackground) || model.peakToBackground < 1) {
    throw new RangeError(`peakToBackground must be finite and >= 1, got ${model.peakToBackground}`);
  }
  assertPositive({
    voltage,
    spacing: model.spacing,
    peakWidth: model.peakWidth,
    centerVoltage: model.centerVoltage,
    sigmaVoltage: model.sigmaVoltage,
  });
}

/**
 * Relative collector current of a crystal bench: a cos(colatitude) background plus a Gaussian beam at the
 * first-order peak, weighted in voltage by a Gaussian envelope. A game model: every number comes in through `model`.
 * @param {number} colatitude radians in [0, PI/2], measured from the incident beam
 * @param {number} voltage accelerating potential in volts, > 0
 * @param {{ spacing: number, peakWidth: number, centerVoltage: number, sigmaVoltage: number, peakToBackground: number }} model
 *   spacing in metres, peakWidth as full width at half maximum in radians, voltages in volts, peakToBackground >= 1
 * @returns {number} relative current
 */
export function collectorCurve(colatitude, voltage, model) {
  assertCollectorInputs(colatitude, voltage, model);
  const background = Math.cos(colatitude);
  const peakAngle = crystalPeakColatitude(voltage, model.spacing);
  if (peakAngle === null) return background;
  const envelope = Math.exp(-((voltage - model.centerVoltage) ** 2) / (2 * model.sigmaVoltage ** 2));
  const shape = Math.exp(-((colatitude - peakAngle) ** 2) / (2 * (model.peakWidth * FWHM_TO_SIGMA) ** 2));
  return background + (model.peakToBackground - 1) * Math.cos(peakAngle) * envelope * shape;
}

export const REDUCED_PLANCK = PLANCK_CONSTANT / (2 * Math.PI);

/**
 * Momentum spread of a minimum-uncertainty Gaussian: sigma_p = hbar / (2 sigma_x) (Kennard 1927).
 * @param {number} sigmaX standard deviation of |psi|^2 in space, metres, > 0
 * @returns {number} kg m/s
 */
export function momentumSpread(sigmaX) {
  assertPositive({ sigmaX });
  return REDUCED_PLANCK / (2 * sigmaX);
}

/**
 * Angular spread of the beam behind a Gaussian slit: sigma_theta = lambda / (4 pi sigma_x).
 * @param {number} wavelength metres, > 0
 * @param {number} sigmaX standard deviation of |psi|^2 in space, metres, > 0
 * @returns {number} radians
 */
export function angularSpread(wavelength, sigmaX) {
  assertPositive({ wavelength, sigmaX });
  return wavelength / (4 * Math.PI * sigmaX);
}

/**
 * First minimum of a sharp-edged slit: sin theta = lambda / width.
 * @param {number} wavelength metres, > 0
 * @param {number} width slit width in metres, > 0
 * @returns {number | null} radians, or null when the wavelength exceeds the width (no minimum)
 */
export function slitFirstMinimum(wavelength, width) {
  assertPositive({ wavelength, width });
  const ratio = wavelength / width;
  return ratio > 1 ? null : Math.asin(ratio);
}

/**
 * Screen position of one electron behind a Gaussian slit: a Box-Muller normal draw of angle sigmaTheta,
 * projected at screenDistance. One event i of the stream, two draws.
 * @param {{ event(i: number): { next(): number } }} stream uniform draws in [0, 1)
 * @param {number} i event index, a non-negative safe integer
 * @param {{ sigmaTheta: number, screenDistance: number }} screen angular spread in radians, distance in metres
 * @returns {number | null} metres from the axis, or null when the electron misses the screen
 */
export function gaussianSlitHit(stream, i, { sigmaTheta, screenDistance }) {
  assertPositive({ sigmaTheta, screenDistance });
  assertIndex(i);
  const e = stream.event(i);
  const u1 = e.next();
  const u2 = e.next();
  const z = Math.sqrt(-2 * Math.log1p(-u1)) * Math.cos(2 * Math.PI * u2);
  const angle = sigmaTheta * z;
  if (Math.abs(angle) >= Math.PI / 2) return null;
  return screenDistance * Math.tan(angle);
}

export const MAX_BIPRISM_TRIES = 64;

/**
 * Fringe period behind a biprism: s = lambda L / d, two virtual sources a distance d apart, screen at L.
 * @param {number} wavelength metres, > 0
 * @param {number} sourceSeparation distance between the two virtual sources in metres, > 0
 * @param {number} distance from the sources to the screen in metres, > 0
 * @returns {number} metres
 */
export function biprismFringeSpacing(wavelength, sourceSeparation, distance) {
  assertPositive({ wavelength, sourceSeparation, distance });
  return (wavelength * distance) / sourceSeparation;
}

/**
 * Relative intensity of the biprism fringes at a screen position: (1 + V cos(2 pi x / s)) / 2.
 * @param {number} x position on the screen in metres
 * @param {number} spacing fringe period in metres, > 0
 * @param {number} visibility in [0, 1]
 * @returns {number} between (1 - V) / 2 and (1 + V) / 2
 */
export function biprismIntensity(x, spacing, visibility) {
  return (1 + visibility * Math.cos((2 * Math.PI * x) / spacing)) / 2;
}

function assertVisibility(visibility) {
  if (!(visibility >= 0 && visibility <= 1)) throw new RangeError(`visibility must be in [0, 1], got ${visibility}`);
}

/**
 * Screen position of one electron behind a biprism: rejection sampling of the fringe intensity over the overlap
 * region [-halfWidth, halfWidth]. One event i of the stream; after MAX_BIPRISM_TRIES rejections the last candidate is kept.
 * @param {{ event(i: number): { next(): number } }} stream uniform draws in [0, 1)
 * @param {number} i event index, a non-negative safe integer
 * @param {{ spacing: number, halfWidth: number, visibility: number }} fringes spacing and halfWidth in metres, visibility in [0, 1]
 * @returns {number} metres from the axis, inside [-halfWidth, halfWidth]
 */
export function biprismHit(stream, i, { spacing, halfWidth, visibility }) {
  assertPositive({ spacing, halfWidth });
  assertVisibility(visibility);
  assertIndex(i);
  const e = stream.event(i);
  let x = 0;
  for (let k = 0; k < MAX_BIPRISM_TRIES; k += 1) {
    x = (2 * e.next() - 1) * halfWidth;
    if (e.next() < biprismIntensity(x, spacing, visibility)) return x;
  }
  return x;
}
