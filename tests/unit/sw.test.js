import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cacheName, strategyFor, staleCaches, precacheList } from '../../src/sw/logic.js';

test('cacheName prefixes the build sha', () => {
  assert.equal(cacheName('abc'), 'qg-quantum-pocket-abc');
});

test('strategyFor picks cache-first for the current build and vendor', () => {
  assert.equal(strategyFor('v/abc/src/main.js', 'abc'), 'cache-first');
  assert.equal(strategyFor('vendor/three-0.187.0/three.module.js', 'abc'), 'cache-first');
});

test('strategyFor picks network-first for the shell', () => {
  assert.equal(strategyFor('', 'abc'), 'network-first');
  assert.equal(strategyFor('index.html', 'abc'), 'network-first');
  assert.equal(strategyFor('manifest.webmanifest', 'abc'), 'network-first');
});

test('strategyFor sends other builds and other files to the network', () => {
  assert.equal(strategyFor('v/old/src/main.js', 'abc'), 'network');
  assert.equal(strategyFor('sw.js', 'abc'), 'network');
});

test('staleCaches keeps only the current cache and leaves other caches alone', () => {
  assert.deepEqual(
    staleCaches(['qg-quantum-pocket-old', 'qg-quantum-pocket-new', 'other'], 'new'),
    ['qg-quantum-pocket-old'],
  );
});

test('staleCaches never touches a cache of another game on the same origin', () => {
  assert.deepEqual(staleCaches(['qg-other-game-x'], 'new'), []);
});

test('a previous worker keeps its cache and its build cache-first', () => {
  const keys = ['qg-quantum-pocket-old', 'qg-quantum-pocket-new', 'other'];
  assert.deepEqual(staleCaches(keys, 'old'), ['qg-quantum-pocket-new']);
  assert.equal(strategyFor('v/old/src/main.js', 'old'), 'cache-first');
});

test('precacheList lists the shell and the versioned and vendor files once, sorted', () => {
  assert.deepEqual(
    precacheList([
      'index.html',
      'sw.js',
      'v/abc/src/main.js',
      'vendor/three-0.187.0/three.module.js',
      'v/abc/src/main.js',
    ]),
    [
      './',
      './index.html',
      './manifest.webmanifest',
      './v/abc/src/main.js',
      './vendor/three-0.187.0/three.module.js',
    ],
  );
});
