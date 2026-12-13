export function hintOf({ ready, selected, note, answer = null, misplaced = null }) {
  if (answer !== null) return answer;
  if (ready) return { key: 'bench.hintReady' };
  if (selected) return misplaced ?? { key: 'bench.hintPlace' };
  if (note) return note;
  return { key: 'bench.hint' };
}

export function fittingInstrument(instruments, slot) {
  return instruments.find((item) => item.slot === slot && item.right) ?? null;
}

export function unsuitableHint(bench, instruments, places) {
  for (const place of places) {
    const item = instruments.find((candidate) => candidate.id === bench[place]);
    if (item?.right === false) return { key: item.hint };
  }
  return null;
}
