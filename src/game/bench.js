export const SLOTS = Object.freeze(['source', 'sample', 'detector', 'accessory']);

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function railSlots(instruments) {
  const used = new Set(instruments.map((instrument) => instrument.slot));
  return SLOTS.filter((slot) => used.has(slot));
}

export function canPlace(instrument, slot) {
  return instrument.slot === slot;
}

export function openPlaces(bench, instruments, picked) {
  return railSlots(instruments).filter((slot) => !bench[slot] && (!picked || canPlace(picked, slot)));
}

export function place(bench, instrument, slot) {
  if (!canPlace(instrument, slot)) return bench;
  const next = removeInstrument(bench, instrument.id);
  return { ...next, [slot]: instrument.id };
}

export function removeInstrument(bench, id) {
  return Object.fromEntries(Object.entries(bench).filter(([, placed]) => placed !== id));
}

export function slotOf(bench, id) {
  return Object.keys(bench).find((slot) => bench[slot] === id) ?? null;
}

export function isReady(bench, places = ['source', 'detector']) {
  return places.every((slot) => Boolean(bench[slot]));
}

export function restoreBench(value, instruments) {
  if (!isObject(value)) return {};
  const known = new Map(instruments.map((instrument) => [instrument.id, instrument]));
  return SLOTS.reduce((bench, slot) => {
    const instrument = known.get(value[slot]);
    if (!instrument || !canPlace(instrument, slot) || slotOf(bench, instrument.id)) return bench;
    return { ...bench, [slot]: instrument.id };
  }, {});
}
