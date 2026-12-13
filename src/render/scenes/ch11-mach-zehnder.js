import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
} from 'three';
import { COLOURS, buildTable, discGeometry, part } from '../bench-models.js';

const HALF_PI = Math.PI / 2;
const QUARTER_TURN = Math.PI / 4;
const BEAM_Y = 0.3;
const ARM_Z = 0.12;
const CORNER_X = 0.22;
const LASER = 0x6a4cff;
const SPLITTER = 0xcfe8ff;
const PLATE = 0x9fd8c4;
const CATHODE = 0xd9a066;
const DISPLAY = 0x7fd36b;
const FILM = 0x2b2b2b;
const FLAME = 0xffa54a;
const SMOKE = 0x3a3a3a;

function lying(geometry) {
  geometry.rotateZ(HALF_PI);
  return geometry;
}

function placed(track, geometry, colour, x, y, z = 0) {
  const mesh = part(track, geometry, colour);
  mesh.position.set(x, y, z);
  return mesh;
}

function seeThrough(mesh, opacity) {
  mesh.material.transparent = true;
  mesh.material.opacity = opacity;
  mesh.material.depthWrite = false;
  return mesh;
}

function groupAt(x, children) {
  const group = new Group();
  group.position.x = x;
  group.add(...children);
  return group;
}

function buildStand(track, x, z, top) {
  const post = placed(track, new CylinderGeometry(0.012, 0.012, top - 0.02, 8), COLOURS.metal, x, 0.02 + (top - 0.02) / 2, z);
  const base = placed(track, new BoxGeometry(0.08, 0.02, 0.08), COLOURS.metal, x, 0.01, z);
  return [post, base];
}

function buildCascade(track) {
  const chamber = placed(track, new BoxGeometry(0.3, 0.3, 0.4), COLOURS.metal, 0, 0.19);
  const window = placed(track, discGeometry(0.04, 16), COLOURS.black, 0.151, BEAM_Y, -ARM_Z);
  const lasers = [-0.1, 0.1].flatMap((z) => [
    placed(track, new BoxGeometry(0.22, 0.08, 0.08), COLOURS.case, -0.27, BEAM_Y, z),
    placed(track, discGeometry(0.025, 12), LASER, -0.159, BEAM_Y, z),
  ]);
  return groupAt(-1.2, [chamber, window, ...lasers]);
}

function buildFlame(track) {
  const foot = placed(track, new CylinderGeometry(0.05, 0.06, 0.04, 16), COLOURS.metal, 0, 0.02);
  const tube = placed(track, new CylinderGeometry(0.012, 0.012, 0.14, 8), COLOURS.metal, 0, 0.11);
  const flame = placed(track, new ConeGeometry(0.03, 0.09, 12), FLAME, 0, 0.225);
  const glass = seeThrough(placed(track, new BoxGeometry(0.006, 0.3, 0.22), SMOKE, 0.12, 0.17), 0.6);
  const glassFoot = placed(track, new BoxGeometry(0.06, 0.02, 0.12), COLOURS.metal, 0.12, 0.01);
  return groupAt(-1.2, [foot, tube, flame, glass, glassFoot]);
}

function buildOptic(track, x, z, colour) {
  const optic = placed(track, new BoxGeometry(0.01, 0.12, 0.12), colour, x, BEAM_Y, z);
  optic.rotation.y = QUARTER_TURN;
  return [optic, ...buildStand(track, x, z, BEAM_Y - 0.06)];
}

function buildInterferometer(track) {
  const base = placed(track, new BoxGeometry(0.6, 0.02, 0.4), COLOURS.case, 0, 0.01);
  const splitters = [[-CORNER_X, -ARM_Z], [CORNER_X, ARM_Z]].flatMap(([x, z]) => {
    const [optic, ...stand] = buildOptic(track, x, z, SPLITTER);
    return [seeThrough(optic, 0.45), ...stand];
  });
  const mirrors = [[-CORNER_X, ARM_Z], [CORNER_X, -ARM_Z]].flatMap(([x, z]) =>
    buildOptic(track, x, z, COLOURS.mirror),
  );
  const marker = seeThrough(placed(track, lying(new CylinderGeometry(0.045, 0.045, 0.008, 24)), PLATE, 0, BEAM_Y, ARM_Z), 0.7);
  return groupAt(0, [base, ...splitters, ...mirrors, marker, ...buildStand(track, 0, ARM_Z, BEAM_Y - 0.045)]);
}

function buildTube(track, z) {
  const tube = placed(track, lying(new CylinderGeometry(0.05, 0.05, 0.32, 16)), COLOURS.black, 0, BEAM_Y, z);
  const cathode = placed(track, discGeometry(0.045, 16), CATHODE, -0.161, BEAM_Y, z);
  cathode.rotation.y = Math.PI;
  return [tube, cathode, ...buildStand(track, 0, z, BEAM_Y - 0.05)];
}

function buildCounters(track) {
  const counter = placed(track, new BoxGeometry(0.14, 0.1, 0.36), COLOURS.case, 0.3, 0.05);
  const displays = [-ARM_Z, ARM_Z].map((z) => placed(track, new BoxGeometry(0.004, 0.04, 0.08), DISPLAY, 0.228, 0.06, z));
  return groupAt(1.1, [...buildTube(track, -ARM_Z), ...buildTube(track, ARM_Z), counter, ...displays]);
}

function buildPlate(track) {
  const holder = placed(track, new BoxGeometry(0.04, 0.3, 0.36), COLOURS.case, 0, 0.2);
  const film = placed(track, new BoxGeometry(0.004, 0.24, 0.3), FILM, -0.022, 0.2);
  return groupAt(1.1, [holder, film, ...buildStand(track, 0, 0, 0.05)]);
}

export function machZehnderBench(track) {
  const table = buildTable(track);
  const cascade = buildCascade(track);
  const interferometer = buildInterferometer(track);
  const counters = buildCounters(track);
  const flame = buildFlame(track);
  const plate = buildPlate(track);
  flame.visible = false;
  plate.visible = false;
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, cascade, interferometer, counters, flame, plate, hemisphere, sun],
    targets: { source: cascade, sample: interferometer, detector: counters },
    variants: { 'attenuated-lamp': flame, plate },
  };
}
