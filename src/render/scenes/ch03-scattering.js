import { BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight } from 'three';
import { COLOURS, buildTable, discGeometry, part } from '../bench-models.js';

const HALF_PI = Math.PI / 2;
const BEAM_Y = 0.22;
const GOLD = 0xc9a227;
const ARM_TURN = Math.PI / 4;

function buildSource(track) {
  const group = new Group();
  group.position.x = -1.2;
  const block = part(track, new BoxGeometry(0.32, 0.32, 0.32), COLOURS.case);
  block.position.set(0, 0.16, 0);
  const tube = part(track, new CylinderGeometry(0.025, 0.025, 0.18, 12), COLOURS.crystal);
  tube.position.set(0, 0.41, 0);
  const slit = part(track, discGeometry(0.03, 12), COLOURS.black);
  slit.position.set(0.161, BEAM_Y, 0);
  group.add(block, tube, slit);
  return group;
}

function buildFoil(track) {
  const group = new Group();
  const frame = part(track, new BoxGeometry(0.04, 0.4, 0.4), COLOURS.metal);
  frame.position.set(0, BEAM_Y, 0);
  const foil = part(track, discGeometry(0.12, 24), GOLD);
  foil.rotation.y = Math.PI;
  foil.position.set(-0.021, BEAM_Y, 0);
  group.add(frame, foil);
  for (const z of [-0.15, 0.15]) {
    const leg = part(track, new BoxGeometry(0.04, 0.06, 0.04), COLOURS.metal);
    leg.position.set(0, 0.03, z);
    group.add(leg);
  }
  return group;
}

function buildScreen(track) {
  const group = new Group();
  group.rotation.y = -ARM_TURN;
  const arm = part(track, new BoxGeometry(0.8, 0.03, 0.06), COLOURS.metal);
  arm.position.set(0.4, 0.03, 0);
  const screen = part(track, new BoxGeometry(0.02, 0.16, 0.16), COLOURS.crystal);
  screen.position.set(0.8, BEAM_Y, 0);
  const microscopeGeometry = new CylinderGeometry(0.05, 0.05, 0.3, 16);
  microscopeGeometry.rotateZ(HALF_PI);
  const microscope = part(track, microscopeGeometry, COLOURS.black);
  microscope.position.set(0.98, BEAM_Y, 0);
  group.add(arm, screen, microscope);
  return group;
}

function buildFlask(track) {
  const group = new Group();
  group.position.set(0.45, 0, -0.45);
  const dewar = part(track, new CylinderGeometry(0.14, 0.14, 0.42, 24), COLOURS.mirror);
  dewar.position.set(0, 0.21, 0);
  const charcoal = part(track, new CylinderGeometry(0.02, 0.02, 0.3, 8), COLOURS.black);
  charcoal.position.set(0, 0.5, 0);
  group.add(dewar, charcoal);
  return group;
}

export function scatteringBench(track) {
  const table = buildTable(track);
  const source = buildSource(track);
  const foil = buildFoil(track);
  const screen = buildScreen(track);
  const flask = buildFlask(track);
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, source, foil, screen, flask, hemisphere, sun],
    targets: { source, sample: foil, detector: screen, accessory: flask },
  };
}
