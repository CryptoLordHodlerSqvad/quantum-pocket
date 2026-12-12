import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
} from 'three';

export const COLOURS = Object.freeze({
  ceramic: 0xd8cfbf,
  black: 0x111111,
  metal: 0x8c8f94,
  table: 0xa27b5c,
  case: 0x7a8696,
  crystal: 0xe9eef2,
  mirror: 0xc9ccd1,
});

const HALF_PI = Math.PI / 2;
const CAVITY_Y = 0.22;

export function part(track, geometry, color) {
  const material = track(new MeshLambertMaterial({ color }));
  const mesh = new Mesh(track(geometry), material);
  mesh.userData.solid = material;
  return mesh;
}

export function discGeometry(radius, segments) {
  const geometry = new CircleGeometry(radius, segments);
  geometry.rotateY(HALF_PI);
  return geometry;
}

export function buildTable(track) {
  const group = new Group();
  const top = part(track, new BoxGeometry(3.4, 0.08, 1.4), COLOURS.table);
  top.position.set(0, -0.04, 0);
  group.add(top);
  return group;
}

function buildDiaphragm(track, x, width) {
  const group = new Group();
  const plate = part(track, new BoxGeometry(0.03, 0.36, width), COLOURS.metal);
  group.add(plate);
  const hole = part(track, discGeometry(0.05, 16), COLOURS.black);
  hole.position.x = 0.016;
  group.add(hole);
  group.position.set(x, CAVITY_Y, 0);
  return group;
}

export function buildCavity(track) {
  const group = new Group();
  const tubeGeometry = new CylinderGeometry(0.16, 0.16, 0.9, 20);
  tubeGeometry.rotateZ(HALF_PI);
  const tube = part(track, tubeGeometry, COLOURS.ceramic);
  tube.position.set(-1.05, CAVITY_Y, 0);
  group.add(tube);

  const mouth = part(track, discGeometry(0.05, 16), COLOURS.black);
  mouth.position.set(-0.599, CAVITY_Y, 0);
  group.add(mouth);

  group.add(buildDiaphragm(track, -0.5, 0.36));
  group.add(buildDiaphragm(track, -0.14, 0.7));

  for (const x of [-1.3, -0.8]) {
    const leg = part(track, new BoxGeometry(0.04, 0.06, 0.04), COLOURS.metal);
    leg.position.set(x, 0.03, 0);
    group.add(leg);
  }
  return group;
}
