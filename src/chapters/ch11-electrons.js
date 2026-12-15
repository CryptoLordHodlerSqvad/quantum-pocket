import { biprismHit } from '../engine/waves.js';
import { createStream } from '../engine/rng.js';
import { photonTotal } from './ch11-photons.js';

export function electronHits(chapter, seed, count) {
  const { fringesShown } = chapter.experiment.biprism;
  const physics = createStream(seed, 'physics');
  const effects = createStream(seed, 'effects');
  const halfWidth = fringesShown / 2;
  const base = photonTotal(chapter);
  const hits = [];
  for (let i = 0; i < count; i += 1) {
    const index = base + i;
    const x = biprismHit(physics, index, { spacing: 1, halfWidth, visibility: 1 });
    hits.push(Object.freeze({ x, y: effects.event(index).next() }));
  }
  return Object.freeze(hits);
}
