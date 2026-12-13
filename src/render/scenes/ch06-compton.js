import { BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight } from 'three';
import { COLOURS, buildTable, discGeometry, part } from '../bench-models.js';

const HALF_PI = Math.PI / 2;
const BEAM_Y = 0.3;
const GRAPHITE = 0x3b3d40;
const COPPER = 0xb87333;
const SODIUM = 0xffc94d;

function glass(track, geometry, colour, opacity) {
  const mesh = part(track, geometry, colour);
  mesh.material.transparent = true;
  mesh.material.opacity = opacity;
  mesh.material.depthWrite = false;
  return mesh;
}

function at(mesh, x, y) {
  mesh.position.set(x, y, 0);
  return mesh;
}

function buildTube(track) {
  const group = new Group();
  group.position.x = -1.2;
  const bulbGeometry = new CylinderGeometry(0.11, 0.11, 0.5, 24);
  bulbGeometry.rotateZ(HALF_PI);
  const targetGeometry = new CylinderGeometry(0.04, 0.04, 0.2, 16);
  targetGeometry.rotateZ(HALF_PI);
  group.add(
    at(glass(track, bulbGeometry, COLOURS.crystal, 0.3), 0, BEAM_Y),
    at(part(track, targetGeometry, COLOURS.metal), 0.12, BEAM_Y),
    at(part(track, new CylinderGeometry(0.02, 0.02, 0.24, 8), COPPER), 0.2, BEAM_Y + 0.16),
    at(part(track, new BoxGeometry(0.04, 0.2, 0.04), COLOURS.metal), -0.16, 0.1),
    at(part(track, new BoxGeometry(0.04, 0.2, 0.04), COLOURS.metal), 0.16, 0.1),
  );
  return group;
}

function buildBlock(track) {
  const group = new Group();
  group.add(
    at(part(track, new BoxGeometry(0.18, 0.22, 0.18), GRAPHITE), 0, BEAM_Y),
    at(part(track, new CylinderGeometry(0.02, 0.02, 0.19, 12), COLOURS.metal), 0, 0.095),
    at(part(track, new BoxGeometry(0.16, 0.02, 0.16), COLOURS.metal), 0, 0.01),
  );
  return group;
}

function buildArm(track) {
  const group = new Group();
  group.rotation.y = HALF_PI;
  group.add(
    at(part(track, new BoxGeometry(0.42, 0.03, 0.06), COLOURS.metal), 0.31, 0.015),
    at(part(track, new BoxGeometry(0.02, 0.34, 0.12), COLOURS.black), 0.18, 0.17),
    at(part(track, new BoxGeometry(0.02, 0.34, 0.12), COLOURS.black), 0.3, 0.17),
  );
  return group;
}

function buildPost(track) {
  return at(part(track, new CylinderGeometry(0.015, 0.015, 0.22, 8), COLOURS.metal), 0.45, 0.13);
}

function buildSpectrometer(track) {
  const group = buildArm(track);
  const chamberGeometry = new CylinderGeometry(0.05, 0.05, 0.2, 16);
  chamberGeometry.rotateZ(HALF_PI);
  const chamber = new Group();
  chamber.position.set(0.45, BEAM_Y, 0);
  chamber.rotation.y = -0.24;
  chamber.add(at(part(track, chamberGeometry, COLOURS.case), 0.16, 0));
  group.add(
    at(part(track, new CylinderGeometry(0.13, 0.13, 0.04, 24), COLOURS.metal), 0.45, 0.02),
    buildPost(track),
    at(glass(track, new BoxGeometry(0.03, 0.12, 0.1), COLOURS.crystal, 0.6), 0.45, BEAM_Y),
    chamber,
  );
  return group;
}

function buildLamp(track) {
  const group = new Group();
  group.position.x = -1.2;
  group.add(
    at(part(track, new BoxGeometry(0.3, 0.36, 0.3), COLOURS.case), 0, 0.18),
    at(part(track, new CylinderGeometry(0.1, 0.12, 0.06, 20), COLOURS.metal), 0, 0.39),
    at(part(track, discGeometry(0.08, 20), SODIUM), 0.151, BEAM_Y),
  );
  return group;
}

function buildPrism(track) {
  const group = buildArm(track);
  group.add(
    at(glass(track, new CylinderGeometry(0.09, 0.09, 0.16, 3), COLOURS.crystal, 0.4), 0.45, BEAM_Y),
    buildPost(track),
  );
  return group;
}

export function comptonBench(track) {
  const table = buildTable(track);
  const tube = buildTube(track);
  const block = buildBlock(track);
  const spectrometer = buildSpectrometer(track);
  const lamp = buildLamp(track);
  const prism = buildPrism(track);
  lamp.visible = false;
  prism.visible = false;
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, tube, block, spectrometer, lamp, prism, hemisphere, sun],
    targets: { source: tube, sample: block, detector: spectrometer },
    variants: { 'sodium-lamp': lamp, 'glass-prism': prism },
  };
}
