import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
} from 'three';
import { COLOURS, buildTable, discGeometry, part } from '../bench-models.js';

const HALF_PI = Math.PI / 2;
const BEAM_Y = 0.3;
const COLLECTOR_TURN = (50 * Math.PI) / 180;
const NICKEL = 0xc9ccd1;
const GRAINS = [0x8a8d92, 0xa4a7ac, 0x6f7277];
const GLOW = 0xb8f2a0;
const HOT = 0xff8a3d;

function lying(geometry) {
  geometry.rotateZ(HALF_PI);
  return geometry;
}

function placed(track, geometry, colour, x, y, z = 0) {
  const mesh = part(track, geometry, colour);
  mesh.position.set(x, y, z);
  return mesh;
}

function buildGun(track) {
  const group = new Group();
  group.position.x = -1.2;
  const housing = placed(track, new BoxGeometry(0.28, 0.24, 0.24), COLOURS.case, 0, BEAM_Y);
  const stand = placed(track, new BoxGeometry(0.04, 0.18, 0.04), COLOURS.metal, 0, 0.09);
  const tube = placed(track, lying(new CylinderGeometry(0.035, 0.035, 0.5, 16)), COLOURS.metal, 0.39, BEAM_Y);
  const aperture = placed(track, discGeometry(0.03, 16), COLOURS.black, 0.641, BEAM_Y);
  const filament = placed(track, discGeometry(0.04, 16), HOT, -0.141, BEAM_Y);
  filament.rotation.y = Math.PI;
  const leads = [-0.06, 0.06].map((x) =>
    placed(track, new CylinderGeometry(0.008, 0.008, 0.12, 6), COLOURS.black, x, BEAM_Y + 0.18),
  );
  group.add(housing, stand, tube, aperture, filament, ...leads);
  return group;
}

function buildHolder(track) {
  const post = placed(track, new CylinderGeometry(0.015, 0.015, 0.22, 8), COLOURS.metal, 0, 0.11);
  const base = placed(track, new BoxGeometry(0.16, 0.02, 0.16), COLOURS.metal, 0, 0.01);
  const backing = placed(track, new BoxGeometry(0.02, 0.2, 0.14), COLOURS.metal, 0.04, BEAM_Y);
  return [post, base, backing];
}

function buildCrystal(track) {
  const group = new Group();
  const crystal = placed(track, new BoxGeometry(0.03, 0.16, 0.1), NICKEL, 0, BEAM_Y);
  group.add(crystal, ...buildHolder(track));
  return group;
}

function buildPolycrystal(track) {
  const group = new Group();
  const grains = [];
  for (let k = 0; k < 9; k += 1) {
    const y = BEAM_Y + (Math.floor(k / 3) - 1) * 0.053;
    const z = ((k % 3) - 1) * 0.033;
    grains.push(placed(track, new BoxGeometry(0.03, 0.053, 0.033), GRAINS[k % 3], 0, y, z));
  }
  group.add(...grains, ...buildHolder(track));
  return group;
}

function buildArm(track) {
  const arm = new Group();
  arm.rotation.y = -(Math.PI - COLLECTOR_TURN);
  const bar = placed(track, new BoxGeometry(0.62, 0.03, 0.05), COLOURS.metal, 0.4, 0.015);
  const post = placed(track, new CylinderGeometry(0.015, 0.015, 0.24, 8), COLOURS.metal, 0.75, 0.12);
  arm.add(bar, post);
  return arm;
}

function buildCollector(track) {
  const arm = buildArm(track);
  const outer = placed(track, new BoxGeometry(0.1, 0.12, 0.12), COLOURS.case, 0.75, BEAM_Y);
  const face = placed(track, new BoxGeometry(0.004, 0.06, 0.06), COLOURS.metal, 0.698, BEAM_Y);
  const aperture = placed(track, new BoxGeometry(0.006, 0.025, 0.025), COLOURS.black, 0.696, BEAM_Y);
  arm.add(outer, face, aperture);
  return arm;
}

function buildScreen(track) {
  const arm = buildArm(track);
  arm.add(placed(track, new BoxGeometry(0.02, 0.24, 0.24), GLOW, 0.75, BEAM_Y));
  return arm;
}

export function diffractionBench(track) {
  const table = buildTable(track);
  const gun = buildGun(track);
  const crystal = buildCrystal(track);
  const collector = buildCollector(track);
  const polycrystal = buildPolycrystal(track);
  const screen = buildScreen(track);
  polycrystal.visible = false;
  screen.visible = false;
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, gun, crystal, collector, polycrystal, screen, hemisphere, sun],
    targets: { source: gun, sample: crystal, detector: collector },
    variants: { polycrystal, 'fluorescent-screen': screen },
  };
}
