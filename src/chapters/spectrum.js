import { LAWS, perWavelength, peakWavelength } from '../engine/radiation.js';

const { planck, wien, rayleighJeans } = LAWS;
const METRE_TO_MICRON = 1e6;

export function evenGrid(from, to, samples) {
  return Array.from({ length: samples }, (_, i) => from + ((to - from) * i) / (samples - 1));
}

export function spectrum(T, { from = 0.05e-6, to = 5e-6, samples = 200 } = {}) {
  const peak = perWavelength(planck, peakWavelength(T), T);
  const lambdas = evenGrid(from, to, samples);
  const scaled = (law) => lambdas.map((lambda) => perWavelength(law, lambda, T) / peak);
  return {
    lambdas,
    planck: scaled(planck),
    wien: scaled(wien),
    rayleighJeans: scaled(rayleighJeans),
  };
}

export function peakMicrons(T) {
  return peakWavelength(T) * METRE_TO_MICRON;
}

export function peakFactor(T, reference) {
  return (T / reference) ** 5;
}

export function challengeDone(challenge, T) {
  switch (challenge.type) {
    case 'peakBelow':
      return peakWavelength(T) <= challenge.wavelength;
    case 'near':
      return Math.abs(T - challenge.temperature) <= challenge.within;
    default:
      throw new RangeError(`unknown challenge type: ${challenge.type}`);
  }
}

const CHANNEL_OFFSETS = [1, 3, 5];

function parseHex(hex) {
  return CHANNEL_OFFSETS.map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function toHex(bytes) {
  return `#${bytes.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function decodeChannel(byte) {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function encodeChannel(l) {
  const c = l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055;
  return Math.round(c * 255);
}

function mixLinear(lo, hi, f) {
  const from = parseHex(lo.hex);
  const to = parseHex(hi.hex);
  return from.map((a, i) => {
    const la = decodeChannel(a);
    return la + (decodeChannel(to[i]) - la) * f;
  });
}

export function colourAt(T, rows) {
  const first = rows[0];
  const last = rows.at(-1);
  if (T <= first.temperature) return first.hex.toLowerCase();
  if (T >= last.temperature) return last.hex.toLowerCase();
  const upper = rows.findIndex((row) => row.temperature > T);
  const lo = rows[upper - 1];
  const hi = rows[upper];
  const f = (T - lo.temperature) / (hi.temperature - lo.temperature);
  return toHex(mixLinear(lo, hi, f).map(encodeChannel));
}
