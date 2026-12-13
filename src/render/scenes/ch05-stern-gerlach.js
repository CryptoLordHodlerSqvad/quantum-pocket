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
const IRON = 0x5f6670;
const CHAMOTTE = 0xb86b45;
const HOT = 0xff8a3d;
const ZINC = 0xdff3d0;

function lying(geometry) {
  geometry.rotateZ(HALF_PI);
  return geometry;
}

function buildStand(track) {
  const post = part(track, new CylinderGeometry(0.02, 0.02, 0.16, 12), COLOURS.metal);
  post.position.set(0, 0.08, 0);
  const base = part(track, new BoxGeometry(0.16, 0.02, 0.16), COLOURS.metal);
  base.position.set(0, 0.01, 0);
  return [post, base];
}

function placed(track, geometry, colour, x, y, z = 0) {
  const mesh = part(track, geometry, colour);
  mesh.position.set(x, y, z);
  return mesh;
}

function buildOven(track) {
  const group = new Group();
  group.position.x = -1.2;
  const body = placed(track, new CylinderGeometry(0.16, 0.18, 0.4, 24), CHAMOTTE, 0, 0.2);
  const slit = placed(track, new BoxGeometry(0.02, 0.2, 0.2), COLOURS.metal, 0.19, BEAM_Y);
  const hole = placed(track, discGeometry(0.03, 12), HOT, 0.201, BEAM_Y);
  const diaphragm = placed(track, new BoxGeometry(0.02, 0.16, 0.16), COLOURS.metal, 0.45, BEAM_Y);
  const diaphragmSlit = placed(track, new BoxGeometry(0.022, 0.012, 0.08), COLOURS.black, 0.45, BEAM_Y);
  const post = placed(track, new BoxGeometry(0.03, 0.22, 0.03), COLOURS.metal, 0.45, 0.11);
  group.add(body, slit, hole, diaphragm, diaphragmSlit, post);
  return group;
}

function buildKnifeMagnet(track) {
  const group = new Group();
  const knifeGeometry = new CylinderGeometry(0.14, 0.14, 0.7, 3);
  knifeGeometry.rotateZ(HALF_PI);
  knifeGeometry.rotateX(HALF_PI);
  const knife = placed(track, knifeGeometry, IRON, 0, BEAM_Y + 0.19);
  const groove = [-0.08, 0.08].map((z) => placed(track, new BoxGeometry(0.7, 0.2, 0.1), IRON, 0, 0.15, z));
  const yoke = placed(track, new BoxGeometry(0.7, 0.62, 0.05), IRON, 0, 0.31, -0.2);
  group.add(knife, ...groove, yoke);
  return group;
}

function buildPlate(track) {
  const group = new Group();
  group.position.x = 1.1;
  const glass = part(track, new BoxGeometry(0.02, 0.3, 0.3), COLOURS.crystal);
  glass.material.transparent = true;
  glass.material.opacity = 0.35;
  glass.material.depthWrite = false;
  glass.position.set(0, BEAM_Y, 0);
  const holder = placed(track, new BoxGeometry(0.06, 0.04, 0.34), COLOURS.metal, 0, BEAM_Y - 0.17);
  group.add(glass, holder, ...buildStand(track));
  return group;
}

function buildFlatMagnet(track) {
  const group = new Group();
  const poles = [BEAM_Y + 0.1, BEAM_Y - 0.1].map((y) => placed(track, new BoxGeometry(0.7, 0.1, 0.3), IRON, 0, y));
  const yoke = placed(track, new BoxGeometry(0.7, 0.4, 0.05), IRON, 0, BEAM_Y, -0.18);
  const stand = placed(track, new BoxGeometry(0.7, 0.15, 0.1), IRON, 0, 0.075);
  group.add(...poles, yoke, stand);
  return group;
}

function buildZincScreen(track) {
  const group = new Group();
  group.position.x = 1.1;
  const screen = placed(track, new BoxGeometry(0.02, 0.16, 0.16), ZINC, 0, BEAM_Y);
  const microscope = placed(track, lying(new CylinderGeometry(0.05, 0.05, 0.3, 16)), COLOURS.black, 0.18, BEAM_Y);
  group.add(screen, microscope, ...buildStand(track));
  return group;
}

export function sternGerlachBench(track) {
  const table = buildTable(track);
  const oven = buildOven(track);
  const knife = buildKnifeMagnet(track);
  const plate = buildPlate(track);
  const flat = buildFlatMagnet(track);
  const zinc = buildZincScreen(track);
  flat.visible = false;
  zinc.visible = false;
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, oven, knife, plate, flat, zinc, hemisphere, sun],
    targets: { source: oven, sample: knife, detector: plate },
    variants: { 'flat-pole-magnet': flat, 'zinc-sulphide-screen': zinc },
  };
}
