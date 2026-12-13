export const BATCH = 10000;

export function defaultWorker() {
  return new Worker(new URL('../workers/orbital.worker.js', import.meta.url), { type: 'module' });
}

export function createCloudSampler({ onBatch, createWorker = defaultWorker }) {
  let worker = null;
  let requestId = 0;

  function ensureWorker() {
    if (worker !== null) return worker;
    worker = createWorker();
    worker.addEventListener('message', ({ data }) => {
      if (data.id !== requestId) return;
      onBatch(data);
    });
    return worker;
  }

  return Object.freeze({
    sample({ n, l, m, seed, count }) {
      requestId += 1;
      ensureWorker().postMessage({ id: requestId, n, l, m, seed, count, batch: BATCH });
    },
    stop() {
      if (worker === null) return;
      requestId += 1;
      worker.postMessage({ id: requestId, stop: true });
    },
    dispose() {
      requestId += 1;
      if (worker === null) return;
      worker.terminate();
      worker = null;
    },
  });
}
