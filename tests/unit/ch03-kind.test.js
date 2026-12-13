import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kind, ANGLE_GRID, curve, judge, log10PerMillion, measuredPoints, scatterings } from '../../src/chapters/ch03.js';
import { kindOf } from '../../src/chapters/kinds.js';

const DEG = Math.PI / 180;
const ch03 = JSON.parse(readFileSync(new URL('../../data/chapters/ch03.json', import.meta.url), 'utf8'));
const golden = JSON.parse(readFileSync(new URL('../physics/golden.json', import.meta.url), 'utf8'));
const { fraction_beyond_90: fraction, thomson_log10_beyond_90: thomsonLog } = golden.scattering;

function relativeClose(actual, expected, relative = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= relative * Math.abs(expected), `${actual} != ${expected}`);
}

function hitsAt(...anglesRad) {
  return anglesRad.map((angle, index) => ({ index: index + 1, angle }));
}

test('kindOf maps the scattering engine to the kind', () => {
  assert.equal(kindOf({ engine: 'scattering' }), kind);
  assert.equal(kind.total(ch03), 1000000);
  assert.deepEqual(kind.domain(), [0, 150]);
  assert.deepEqual(kind.range(), [-1, 5]);
  assert.deepEqual(kind.thumbKeys, { x: 'ch03.thumbX', y: 'ch03.thumbY' });
});

test('log10PerMillion matches the golden values at 90 degrees', () => {
  relativeClose(log10PerMillion(ch03, 'rutherford', 90), 6 + Math.log10(fraction.value));
  relativeClose(log10PerMillion(ch03, 'thomson', 90), 6 + thomsonLog.value);
  assert.equal(log10PerMillion(ch03, 'unknown', 90), null);
});

test('curve samples the grid and drops formulas without a curve', () => {
  const two = curve(ch03, 'rutherford', [0, 15, 90]);
  assert.deepEqual(
    two.map((p) => p.x),
    [15, 90],
  );
  const full = curve(ch03, 'rutherford');
  assert.equal(full.length, ANGLE_GRID.length);
  assert.equal(full.length, 180);
  for (let i = 1; i < full.length; i += 1) assert.ok(full[i].y < full[i - 1].y);
  assert.ok(curve(ch03, 'thomson', [1, 4])[1].y < -1);
  assert.deepEqual(curve(ch03, 'wave'), []);
});

test('scatterings are reproducible, start above the smallest angle and match the judge count', () => {
  const hits = scatterings(ch03, 1);
  assert.deepEqual(scatterings(ch03, 1), hits);
  assert.ok(hits.every((hit) => hit.angle > 5 * DEG));
  const beyond90 = hits.filter((hit) => hit.angle > 90 * DEG).length;
  assert.equal(beyond90, judge(ch03, hits, 'rutherford').count);
});

test('measuredPoints counts hits beyond each angle and skips empty angles', () => {
  const hits = hitsAt(20 * DEG, 100 * DEG, 160 * DEG);
  const points = measuredPoints(ch03, hits);
  const at = (x) => points.find((p) => p.x === x);
  assert.equal(at(15).count, 3);
  assert.equal(at(15).y, Math.log10(3));
  assert.equal(at(75).count, 2);
  assert.equal(at(105).count, 1);
  assert.equal(at(150).count, 1);
  assert.equal(at(150).sigma, Math.LOG10E);
  assert.ok(points.every((p) => p.count > 0));
});

test('judge: one back hit refutes Thomson and supports Rutherford', () => {
  const hits = hitsAt(2);
  const thomson = judge(ch03, hits, 'thomson');
  assert.equal(thomson.holds, false);
  assert.equal(thomson.count, 1);
  assert.equal(thomson.expected, 0);
  assert.equal(thomson.zeros, Math.round(Math.log10(1 / 1e6) - thomsonLog.value));
  assert.equal(thomson.zeros, 5100);
  assert.equal(thomson.thomson, 5106);
  assert.equal(judge(ch03, hits, 'rutherford').holds, true);
});

test('judge: no back hit supports Thomson with no zeros', () => {
  const verdict = judge(ch03, [], 'thomson');
  assert.equal(verdict.holds, true);
  assert.equal(verdict.count, 0);
  assert.equal(verdict.zeros, null);
});

test('judge: 25 back hits refute Rutherford', () => {
  const hits = hitsAt(...Array(25).fill(2));
  const verdict = judge(ch03, hits, 'rutherford');
  assert.equal(verdict.holds, false);
  relativeClose(verdict.expected, 1e6 * fraction.value);
});
