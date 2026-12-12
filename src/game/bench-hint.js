export function hintOf({ ready, selected, note }) {
  if (ready) return { key: 'bench.hintReady' };
  if (selected) return { key: 'bench.hintPlace' };
  if (note) return note;
  return { key: 'bench.hint' };
}

export function fittingInstrument(instruments, slot) {
  return instruments.find((item) => item.slot === slot && item.right) ?? null;
}
