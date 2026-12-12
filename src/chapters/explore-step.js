import { DEPTHS } from '../i18n/t.js';

export function exploreStep(explore, depth) {
  return explore.steps[depth ?? DEPTHS[0]];
}

export function snapTemperature(explore, step, value) {
  const snapped = explore.min + Math.round((value - explore.min) / step) * step;
  return Math.min(explore.max, Math.max(explore.min, snapped));
}
