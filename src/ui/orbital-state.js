const MAX_N = 4;

export const INITIAL_STATE = Object.freeze({ n: 2, l: 1, m: 0 });

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function clampOrbital({ n, l, m }) {
  const nValue = clamp(n, 1, MAX_N);
  const lValue = clamp(l, 0, nValue - 1);
  return { n: nValue, l: lValue, m: clamp(m, -lValue, lValue) };
}

export function step(state, key, delta) {
  return clampOrbital({ ...state, [key]: state[key] + delta });
}

export function cloudExtent(n) {
  return 4 * n * n + 6;
}

export function orbitalName({ n, l, m }, names) {
  return `${n}${names.letters[l]}${names.subscripts[`${l},${m}`]}`;
}
