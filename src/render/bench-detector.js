import { BoxGeometry, DoubleSide, Group, SphereGeometry } from 'three';
import { COLOURS, discGeometry, part } from './bench-models.js';
import { detectorStations } from './detector-path.js';

const HALF_PI = Math.PI / 2;
const BEAM_Y = 0.22;
const WALL_HEIGHT = 0.34;
const WALL_THICKNESS = 0.03;
const CASE_LENGTH = 1.4;
const CASE_WIDTH = 1;
const FLOOR_THICKNESS = 0.02;
const SCREEN_X = -0.07;
const PLATE_Y = 0.17;
const MIRROR_Y = 0.2;
const MIRROR_RADIUS = 0.3;
const MIRROR_CAP = 0.45;
const PILE_Y = 0.12;
const PILE_FACE_X = 0.065;

const BUILDERS = Object.freeze({
  plate: buildPlate,
  mirror: buildMirror,
  thermopile: buildThermopile,
});

export function buildDetector(track) {
  const group = new Group();
  group.add(buildCase(track));
  group.add(buildEntrance(track));
  group.add(buildScreen(track));
  for (const station of detectorStations()) group.add(BUILDERS[station.kind](track, station));
  return group;
}

function placed(object, x, y, z) {
  object.position.set(x, y, z);
  return object;
}

function turned(object, yaw) {
  object.rotation.y = yaw;
  return object;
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

function buildScreen(track) {
  const screen = part(track, new BoxGeometry(0.02, 0.16, 0.16), COLOURS.metal);
  return placed(screen, SCREEN_X, BEAM_Y, 0);
}

function buildPlate(track, { at: [x, z], yaw }) {
  const plate = part(track, new BoxGeometry(0.02, 0.22, 0.18), COLOURS.crystal);
  return placed(turned(plate, yaw), x, PLATE_Y, z);
}

function buildMirror(track, { at: [x, z], yaw }) {
  const geometry = new SphereGeometry(MIRROR_RADIUS, 16, 4, 0, Math.PI * 2, 0, MIRROR_CAP);
  const dish = part(track, geometry, COLOURS.mirror);
  dish.userData.solid.side = DoubleSide;
  dish.rotation.z = HALF_PI;
  const group = new Group();
  group.add(placed(dish, MIRROR_RADIUS, 0, 0));
  return placed(turned(group, yaw), x, MIRROR_Y, z);
}

function buildThermopile(track, { at: [x, z], yaw }) {
  const group = new Group();
  group.add(part(track, new BoxGeometry(0.12, 0.2, 0.1), COLOURS.metal));
  const face = part(track, new BoxGeometry(0.01, 0.12, 0.08), COLOURS.black);
  group.add(placed(face, PILE_FACE_X, 0, 0));
  return placed(turned(group, yaw), x, PILE_Y, z);
}
