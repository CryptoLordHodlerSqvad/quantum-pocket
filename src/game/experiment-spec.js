import { SLOTS, isReady } from './bench.js';

export function experimentSpec(bench, chapter) {
  const ready = isReady(bench);
  const placed = SLOTS.filter((slot) => bench[slot]).map((slot) => bench[slot]);
  const placedInstruments = placed.map((id) => chapter.instruments.find((item) => item.id === id));
  return {
    ready,
    suitable: ready && placedInstruments.every((instrument) => instrument?.right === true),
    instruments: placed,
    experiment: ready ? chapter.experiment : null,
  };
}
