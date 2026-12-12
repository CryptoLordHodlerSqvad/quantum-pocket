import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DETECTOR_PATH, detectorStations } from '../../src/render/detector-path.js';

const CASE_HALF_WIDTH = 0.5;

function unit([x, z]) {
  const length = Math.hypot(x, z);
  return [x / length, z / length];
}

function toward([fromX, fromZ], [toX, toZ]) {
  return unit([toX - fromX, toZ - fromZ]);
}

function facing(yaw) {
  return [Math.cos(yaw), -Math.sin(yaw)];
}

function reflect([dx, dz], [nx, nz]) {
  const dot = dx * nx + dz * nz;
  return [dx - 2 * dot * nx, dz - 2 * dot * nz];
}

function assertClose([ax, az], [bx, bz]) {
  assert.ok(Math.hypot(ax - bx, az - bz) < 1e-9, `${[ax, az]} != ${[bx, bz]}`);
}

test('every plate and the mirror reflect the beam from the previous station to the next', () => {
  const stations = detectorStations();
  stations.forEach((station, index) => {
    if (station.kind === 'thermopile') return;
    const previous = DETECTOR_PATH[index].at;
    const next = DETECTOR_PATH[index + 2].at;
    const incoming = toward(previous, station.at);
    assertClose(reflect(incoming, facing(station.yaw)), toward(station.at, next));
  });
});

test('the thermopile faces the last plate', () => {
  const stations = detectorStations();
  const pile = stations.at(-1);
  assert.equal(pile.kind, 'thermopile');
  assertClose(facing(pile.yaw), toward(pile.at, stations.at(-2).at));
});

test('the condensing mirror stands by a side wall with the thermopile beside it (Fig. 1)', () => {
  const stations = detectorStations();
  const [mirrorX, mirrorZ] = stations.find(({ kind }) => kind === 'mirror').at;
  const [pileX, pileZ] = stations.find(({ kind }) => kind === 'thermopile').at;
  assert.ok(Math.abs(mirrorZ) > 0.6 * CASE_HALF_WIDTH);
  assert.ok(Math.abs(pileZ) > 0.5 * CASE_HALF_WIDTH);
  assert.equal(Math.sign(pileZ), Math.sign(mirrorZ));
  assert.ok(pileX > mirrorX);
});

test('the beam meets four crystal plates and the mirror before the thermopile', () => {
  const kinds = detectorStations().map(({ kind }) => kind);
  assert.equal(kinds.filter((kind) => kind === 'plate').length, 4);
  assert.equal(kinds.filter((kind) => kind === 'mirror').length, 1);
  assert.equal(kinds.at(-1), 'thermopile');
});
