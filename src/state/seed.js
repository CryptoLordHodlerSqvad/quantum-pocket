const DEFAULT_SEED = 1;
const MAX_SEED = 4294967295;

export function seedFrom(search) {
  const value = Number(new URLSearchParams(search).get('seed') ?? DEFAULT_SEED);
  return Number.isInteger(value) && value >= 0 && value <= MAX_SEED ? value : DEFAULT_SEED;
}
