import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
} from 'three';
import { COLOURS, buildTable, discGeometry, part } from '../bench-models.js';
import { buildLamp } from './ch04-spectrum.js';

const HALF_PI = Math.PI / 2;
const BEAM_Y = 0.3;
const ARM_Z = 0.12;
const LASER = 0x6a4cff;
const CUBE = 0xcfe8ff;
const FACE = 0x5a7a99;
const CATHODE = 0xd9a066;
const DISPLAY = 0x7fd36b;
const FILM = 0x2b2b2b;

function lying(geometry) {
  geometry.rotateZ(HALF_PI);
  return geometry;
}

function placed(track, geometry, colour, x, y, z = 0) {
  const mesh = part(track, geometry, colour);
  mesh.position.set(x, y, z);
  return mesh;
}

function buildCascade(track) {
  const group = new Group();
  group.position.x = -1.2;
  const chamber = placed(track, new BoxGeometry(0.3, 0.3, 0.4), COLOURS.metal, 0, 0.19);
  group.add(chamber);
  for (const z of [-ARM_Z, ARM_Z]) {
    group.add(placed(track, discGeometry(0.04, 16), COLOURS.black, 0.151, BEAM_Y, z));
    group.add(placed(track, new BoxGeometry(0.22, 0.08, 0.08), COLOURS.case, -0.27, BEAM_Y, z));
    group.add(placed(track, discGeometry(0.025, 12), LASER, -0.159, BEAM_Y, z));
  }
  return group;
}

function buildStand(track, z) {
  const height = BEAM_Y - 0.07;
  const post = placed(track, new CylinderGeometry(0.012, 0.012, height, 8), COLOURS.metal, 0, height / 2, z);
  const base = placed(track, new BoxGeometry(0.1, 0.02, 0.1), COLOURS.metal, 0, 0.01, z);
  return [post, base];
}

function buildCube(track, z) {
  const cube = placed(track, new BoxGeometry(0.14, 0.14, 0.14), CUBE, 0, BEAM_Y, z);
  cube.material.transparent = true;
  cube.material.opacity = 0.45;
  cube.material.depthWrite = false;
  const face = placed(track, new BoxGeometry(0.19, 0.14, 0.004), FACE, 0, BEAM_Y, z);
  face.rotation.y = Math.PI / 4;
  return [cube, face, ...buildStand(track, z)];
}

function buildPolarizers(track) {
  const group = new Group();
  group.add(...buildCube(track, -ARM_Z), ...buildCube(track, ARM_Z));
  return group;
}

function buildMirror(track) {
  const group = new Group();
  const plate = placed(track, new BoxGeometry(0.01, 0.2, 0.2), COLOURS.mirror, 0, BEAM_Y);
  plate.rotation.y = Math.PI / 4;
  group.add(plate, ...buildStand(track, 0));
  return group;
}

function buildTube(track, z) {
  const tube = placed(track, lying(new CylinderGeometry(0.05, 0.05, 0.32, 16)), COLOURS.black, 0, BEAM_Y, z);
  const cathode = placed(track, discGeometry(0.045, 16), CATHODE, -0.161, BEAM_Y, z);
  cathode.rotation.y = Math.PI;
  return [tube, cathode, ...buildStand(track, z)];
}

function buildDetectors(track) {
  const group = new Group();
  group.position.x = 1.1;
  group.add(
    ...buildTube(track, -ARM_Z),
    ...buildTube(track, ARM_Z),
    placed(track, new BoxGeometry(0.16, 0.1, 0.12), COLOURS.case, 0.1, 0.05, 0),
    placed(track, new BoxGeometry(0.004, 0.04, 0.08), DISPLAY, 0.018, 0.06, 0),
  );
  return group;
}

function buildPlate(track) {
  const group = new Group();
  group.position.x = 1.1;
  const holder = placed(track, new BoxGeometry(0.04, 0.3, 0.36), COLOURS.case, 0, 0.2);
  const film = placed(track, new BoxGeometry(0.004, 0.24, 0.3), FILM, -0.022, 0.2);
  group.add(holder, film, ...buildStand(track, 0));
  return group;
}

export function bellBench(track) {
  const table = buildTable(track);
  const cascade = buildCascade(track);
  const polarizers = buildPolarizers(track);
  const detectors = buildDetectors(track);
  const lamp = buildLamp(track);
  const mirror = buildMirror(track);
  const plate = buildPlate(track);
  lamp.visible = false;
  mirror.visible = false;
  plate.visible = false;
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, cascade, polarizers, detectors, lamp, mirror, plate, hemisphere, sun],
    targets: { source: cascade, sample: polarizers, detector: detectors },
    variants: { 'incandescent-lamp': lamp, 'half-silvered-mirror': mirror, 'photographic-plate': plate },
  };
}
