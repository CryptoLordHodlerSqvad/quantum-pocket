import { BoxGeometry, DoubleSide, Group, SphereGeometry } from 'three';
import { COLOURS, discGeometry, part } from './bench-models.js';

const HALF_PI = Math.PI / 2;
const BEAM_Y = 0.22;
const WALL_HEIGHT = 0.34;
const WALL_THICKNESS = 0.03;
const CASE_LENGTH = 1.4;
const CASE_WIDTH = 1;
const FLOOR_THICKNESS = 0.02;
const PLATE_X = [0.25, 0.5, 0.75, 1.0];
const PLATE_Z = 0.12;
const PLATE_TILT = 0.7;
const PLATE_Y = 0.17;
const MIRROR_X = 1.0;
const MIRROR_Y = 0.2;
const MIRROR_RADIUS = 0.3;
const MIRROR_CAP = 0.45;
const PILE_X = 1.05;
const PILE_Y = 0.12;
const PILE_Z = -0.33;
const PILE_FACE_X = 0.065;
const PILE_TURN = -Math.atan2(0.33, 0.25);

export function buildDetector(track) {
  const group = new Group();
  group.add(buildCase(track));
  group.add(buildEntrance(track));
  PLATE_X.forEach((x, index) => group.add(buildPlate(track, x, index)));
  group.add(buildMirror(track));
  group.add(buildThermopile(track));
  return group;
}

function placed(mesh, x, y, z) {
  mesh.position.set(x, y, z);
  return mesh;
}

function wall(track, width, height, depth, x, y, z) {
  const mesh = part(track, new BoxGeometry(width, height, depth), COLOURS.case);
  return placed(mesh, x, y, z);
}

function buildCase(track) {
  const group = new Group();
  const wallY = WALL_HEIGHT / 2;
  const leftX = WALL_THICKNESS / 2;
  const rightX = CASE_LENGTH - WALL_THICKNESS / 2;
  const endZ = CASE_WIDTH / 2 - WALL_THICKNESS / 2;
  const floorY = FLOOR_THICKNESS / 2;
  group.add(wall(track, CASE_LENGTH, FLOOR_THICKNESS, CASE_WIDTH, CASE_LENGTH / 2, floorY, 0));
  group.add(wall(track, WALL_THICKNESS, WALL_HEIGHT, CASE_WIDTH, leftX, wallY, 0));
  group.add(wall(track, WALL_THICKNESS, WALL_HEIGHT, CASE_WIDTH, rightX, wallY, 0));
  group.add(wall(track, CASE_LENGTH, WALL_HEIGHT, WALL_THICKNESS, CASE_LENGTH / 2, wallY, -endZ));
  group.add(wall(track, CASE_LENGTH, WALL_HEIGHT, WALL_THICKNESS, CASE_LENGTH / 2, wallY, endZ));
  return group;
}

function buildEntrance(track) {
  const hole = part(track, discGeometry(0.05, 16), COLOURS.black);
  hole.rotation.y = Math.PI;
  return placed(hole, -0.02, BEAM_Y, 0);
}

function buildPlate(track, x, index) {
  const side = index % 2 === 0 ? 1 : -1;
  const plate = part(track, new BoxGeometry(0.02, 0.22, 0.18), COLOURS.crystal);
  plate.rotation.y = side * PLATE_TILT;
  return placed(plate, x, PLATE_Y, side * PLATE_Z);
}

function buildMirror(track) {
  const geometry = new SphereGeometry(MIRROR_RADIUS, 16, 4, 0, Math.PI * 2, 0, MIRROR_CAP);
  const mirror = part(track, geometry, COLOURS.mirror);
  mirror.userData.solid.side = DoubleSide;
  mirror.rotation.z = -HALF_PI;
  return placed(mirror, MIRROR_X, MIRROR_Y, 0);
}

function buildThermopile(track) {
  const group = new Group();
  const body = part(track, new BoxGeometry(0.12, 0.2, 0.1), COLOURS.metal);
  group.add(placed(body, 0, 0, 0));
  const face = part(track, new BoxGeometry(0.01, 0.12, 0.08), COLOURS.black);
  group.add(placed(face, PILE_FACE_X, 0, 0));
  group.rotation.y = PILE_TURN;
  return placed(group, PILE_X, PILE_Y, PILE_Z);
}
