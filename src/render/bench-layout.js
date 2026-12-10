export const VIEW_YAW = -0.6;
export const VIEW_PITCH = 0.55;
export const BENCH_HALF_WIDTH = 1.7;

export function fitScale(aspect, halfHeight) {
  if (!Number.isFinite(aspect) || aspect <= 0) return 1;
  return Math.min(1, (aspect * halfHeight) / BENCH_HALF_WIDTH);
}

export function placeLooks(slots, places) {
  return Object.fromEntries(
    places.map((place) => [
      place,
      typeof slots[place] === 'string' && slots[place] !== '' ? 'mounted' : 'ghost',
    ]),
  );
}
