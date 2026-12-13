import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BATCH, createCloudSampler } from '../../src/ui/ch08-sampler.js';

const root = new URL('../../', import.meta.url);

class FakeWorker {
  constructor() {
    this.messages = [];
    this.listeners = [];
    this.terminated = 0;
  }

  postMessage(message) {
    this.messages.push(message);
  }

  addEventListener(type, fn) {
    if (type === 'message') this.listeners.push(fn);
  }

  terminate() {
    this.terminated += 1;
  }

  emit(data) {
    for (const fn of this.listeners) fn({ data });
  }
}

function setup() {
  const workers = [];
  const received = [];
  const sampler = createCloudSampler({
    onBatch: (data) => received.push(data.id),
    createWorker: () => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker;
    },
  });
  return { workers, received, sampler };
}

const request = { n: 2, l: 0, m: 0, seed: 7, count: 233333 };

test('no worker is made before the first sample', () => {
  const { workers } = setup();
  assert.equal(workers.length, 0);
});

test('the first sample posts a request with the batch size', () => {
  const { workers, sampler } = setup();
  sampler.sample(request);
  assert.equal(workers.length, 1);
  assert.deepEqual(workers[0].messages, [
    { id: 1, n: 2, l: 0, m: 0, seed: 7, count: 233333, batch: BATCH },
  ]);
});

test('only batches of the current request reach onBatch', () => {
  const { workers, received, sampler } = setup();
  sampler.sample(request);
  workers[0].emit({ id: 1 });
  assert.deepEqual(received, [1]);
  sampler.sample(request);
  workers[0].emit({ id: 1 });
  workers[0].emit({ id: 2 });
  assert.deepEqual(received, [1, 2]);
});

test('dispose drops the batches of the disposed sample', () => {
  const { workers, received, sampler } = setup();
  sampler.sample(request);
  sampler.sample(request);
  sampler.dispose();
  workers[0].emit({ id: 2 });
  assert.deepEqual(received, []);
});

test('the sampler has no stop member', () => {
  const { sampler } = setup();
  assert.equal('stop' in sampler, false);
});

test('dispose terminates the worker once and the next sample makes a new one', () => {
  const { workers, sampler } = setup();
  sampler.sample(request);
  sampler.dispose();
  assert.equal(workers[0].terminated, 1);
  sampler.sample(request);
  assert.equal(workers.length, 2);
  assert.equal(workers[0].terminated, 1);
});

test('the cloud view wires the explore stage, the scene and the sampler', async () => {
  const text = await readFile(new URL('src/ui/ch08-cloud.js', root), 'utf8');
  for (const name of [
    'createCloudScene',
    'createExploreStage',
    'createCloudSampler',
    'cloudExtent',
    'pointsFor',
    'sliceHalf',
    'shellCounts',
  ]) {
    assert.ok(text.includes(name), `missing ${name}`);
  }
  for (const needle of ['stage.hide()', 'sampler.dispose()', 'createScene: () => scene', 'Math.PI / 6']) {
    assert.ok(text.includes(needle), `missing ${needle}`);
  }
});
