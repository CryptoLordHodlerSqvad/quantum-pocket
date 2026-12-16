export const BENCH_TOKENS = Object.freeze({
  body: '--text',
  metal: '--text-2',
  detail: '--shade',
  table: '--grid',
  ghost: '--line',
  lit: '--mark',
});

export function readPalette(read) {
  return Object.fromEntries(
    Object.entries(BENCH_TOKENS).map(([role, token]) => [role, String(read(token)).trim()]),
  );
}
