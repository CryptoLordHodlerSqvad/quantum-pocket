import { createOrbitalSampler } from '../engine/orbital-sampler.js';
import { createStream } from '../engine/rng.js';

const XYZ = 3;
const POSITIVE_RGB = [0.25, 0.78, 1];
const NEGATIVE_RGB = [1, 0.48, 0.24];

let currentId = 0;

function buildBatch(sampler, stream, start, size) {
  const positions = new Float32Array(size * XYZ);
  const colors = new Float32Array(size * XYZ);
  for (let k = 0; k < size; k += 1) {
    const { x, y, z, sign } = sampler.sample(stream.event(start + k));
    positions.set([x, y, z], k * XYZ);
    colors.set(sign > 0 ? POSITIVE_RGB : NEGATIVE_RGB, k * XYZ);
  }
  return { positions, colors };
}

function nextTick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function run({ id, n, l, m, seed, count, batch }) {
  const sampler = createOrbitalSampler(n, l, m);
  const stream = createStream(seed, 'physics');
  for (let start = 0; start < count; start += batch) {
    if (id !== currentId) return;
    const size = Math.min(batch, count - start);
    const { positions, colors } = buildBatch(sampler, stream, start, size);
    const done = start + size >= count;
    self.postMessage({ id, positions, colors, done }, [positions.buffer, colors.buffer]);
    if (!done) await nextTick();
  }
}

self.addEventListener('message', ({ data }) => {
  currentId = data.id;
  if (data.stop) return;
  run(data);
});
