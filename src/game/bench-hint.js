export function hintOf({ ready, selected, note }) {
  if (ready) return { key: 'bench.hintReady' };
  if (selected) return { key: 'bench.hintPlace' };
  if (note) return note;
  return { key: 'bench.hint' };
}
