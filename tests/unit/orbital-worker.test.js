import { test, after } from 'node:test';
import assert from 'node:assert/strict';

const posted = [];
let listener = null;

globalThis.self = {
  addEventListener(type, fn) {
    listener = fn;
  },
  postMessage(message) {
    posted.push(message);
  },
};

await import('../../src/workers/orbital.worker.js');

after(() => {
  delete globalThis.self;
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('a stop message ends sampling after the first batch', async () => {
  posted.length = 0;
  listener({ data: { id: 1, n: 1, l: 0, m: 0, seed: 1, count: 10, batch: 2 } });
  assert.equal(posted.length, 1);
  listener({ data: { id: 2, stop: true } });
  await tick();
  await tick();
  assert.equal(posted.length, 1);
  assert.ok(posted.every((message) => message.id === 1));
});

test('without a stop message every batch is posted', async () => {
  posted.length = 0;
  listener({ data: { id: 3, n: 1, l: 0, m: 0, seed: 1, count: 10, batch: 2 } });
  for (let i = 0; i < 10; i += 1) await tick();
  assert.equal(posted.length, 5);
  assert.equal(posted.at(-1).done, true);
  assert.ok(posted.every((message) => message.positions.length === 6));
});
