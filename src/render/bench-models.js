import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
} from 'three';

export const COLOURS = Object.freeze({
  ceramic: 'body',
  black: 'detail',
  metal: 'metal',
  table: 'table',
  case: 'metal',
  crystal: 'body',
  mirror: 'body',
});

const HALF_PI = Math.PI / 2;
const CAVITY_Y = 0.22;
const HEMISPHERE_INTENSITY = 2;
const SUN_INTENSITY = 1.5;

export function solid(track, geometry, color) {
  const material = track(new MeshLambertMaterial({ color }));
  const mesh = new Mesh(track(geometry), material);
  mesh.userData.solid = material;
  return mesh;
}

export function part(track, geometry, role) {
  const mesh = solid(track, geometry);
  mesh.userData.role = role;
  return mesh;
}

export function benchLights() {
  const hemisphere = new HemisphereLight();
  hemisphere.intensity = HEMISPHERE_INTENSITY;
  const sun = new DirectionalLight();
  sun.intensity = SUN_INTENSITY;
  sun.position.set(2, 3, 4);
  return [hemisphere, sun];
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
