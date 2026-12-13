import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { COLOURS, buildTable, part } from '../bench-models.js';

const HALF_PI = Math.PI / 2;
const AXIS_Y = 0.3;
const ATOM = 0x5aa9e6;

function glass(track, geometry, colour, opacity) {
  const mesh = part(track, geometry, colour);
  mesh.material.transparent = true;
  mesh.material.opacity = opacity;
  mesh.material.depthWrite = false;
  return mesh;
}

function place(mesh, x, y, z = 0) {
  mesh.position.set(x, y, z);
  return mesh;
}

function buildCell(track) {
  const group = new Group();
  group.position.x = -0.9;
  const cellGeometry = new CylinderGeometry(0.2, 0.2, 0.6, 24);
  cellGeometry.rotateZ(HALF_PI);
  group.add(place(glass(track, cellGeometry, COLOURS.crystal, 0.3), 0, AXIS_Y));
  const atoms = [
    [-0.2, 0.36, 0.05],
    [-0.12, 0.25, -0.09],
    [-0.03, 0.34, -0.02],
    [0.05, 0.24, 0.08],
    [0.12, 0.37, -0.07],
    [0.2, 0.28, 0.03],
    [-0.18, 0.28, 0.1],
    [0, 0.3, 0.12],
    [0.17, 0.33, -0.12],
  ];
  for (const [x, y, z] of atoms) {
    group.add(place(part(track, new SphereGeometry(0.035, 10, 8), ATOM), x, y, z));
  }
  for (const x of [-0.2, 0.2]) {
    group.add(place(part(track, new BoxGeometry(0.04, 0.1, 0.04), COLOURS.metal), x, 0.05));
  }
  return group;
}

function buildDetector(track) {
  const group = new Group();
  group.position.x = 0.9;
  group.add(
    place(part(track, new BoxGeometry(0.04, 0.4, 0.4), COLOURS.case), 0, AXIS_Y),
    place(part(track, new BoxGeometry(0.005, 0.34, 0.34), COLOURS.black), -0.023, AXIS_Y),
    place(part(track, new CylinderGeometry(0.02, 0.02, 0.1, 8), COLOURS.metal), 0, 0.05),
    place(part(track, new BoxGeometry(0.16, 0.02, 0.16), COLOURS.metal), 0, 0.01),
  );
  return group;
}

function buildTrap(track) {
  const group = new Group();
  group.position.x = -0.9;
  const ringGeometry = new TorusGeometry(0.14, 0.015, 8, 32);
  ringGeometry.rotateY(HALF_PI);
  group.add(
    place(part(track, ringGeometry, COLOURS.metal), 0, AXIS_Y),
    place(part(track, new SphereGeometry(0.035, 10, 8), ATOM), 0, AXIS_Y),
    place(part(track, new CylinderGeometry(0.015, 0.015, 0.16, 8), COLOURS.metal), 0, 0.08),
  );
  return group;
}

function buildCamera(track) {
  const group = new Group();
  group.position.x = 0.9;
  const lensGeometry = new CylinderGeometry(0.06, 0.06, 0.1, 20);
  lensGeometry.rotateZ(HALF_PI);
  group.add(
    place(part(track, new BoxGeometry(0.22, 0.16, 0.18), COLOURS.case), 0, AXIS_Y),
    place(part(track, lensGeometry, COLOURS.black), -0.16, AXIS_Y),
    place(part(track, new CylinderGeometry(0.015, 0.015, 0.22, 8), COLOURS.metal), 0, 0.11),
  );
  return group;
}

export function orbitalBench(track) {
  const table = buildTable(track);
  const cell = buildCell(track);
  const detector = buildDetector(track);
  const trap = buildTrap(track);
  const camera = buildCamera(track);
  trap.visible = false;
  camera.visible = false;
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, cell, detector, trap, camera, hemisphere, sun],
    targets: { source: cell, detector },
    variants: { 'one-atom': trap, 'tracking-camera': camera },
  };
}
