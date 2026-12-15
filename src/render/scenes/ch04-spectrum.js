import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  SphereGeometry,
} from 'three';
import { COLOURS, buildTable, part } from '../bench-models.js';

const HALF_PI = Math.PI / 2;
const AXIS_Y = 0.3;
const GLOW = 0xd36cff;
const FILAMENT = 0xffb347;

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

function buildTube(track) {
  const group = new Group();
  group.position.x = -1.2;
  const glass = part(track, lying(new CylinderGeometry(0.08, 0.08, 0.7, 24)), COLOURS.crystal);
  glass.material.transparent = true;
  glass.material.opacity = 0.3;
  glass.material.depthWrite = false;
  glass.position.set(0, AXIS_Y, 0);
  const glow = part(track, lying(new CylinderGeometry(0.025, 0.025, 0.6, 12)), GLOW);
  glow.position.set(0, AXIS_Y, 0);
  group.add(glass, glow);
  for (const x of [-0.36, 0.36]) {
    const electrode = part(track, lying(new CylinderGeometry(0.09, 0.09, 0.05, 20)), COLOURS.metal);
    electrode.position.set(x, AXIS_Y, 0);
    group.add(electrode);
  }
  for (const x of [-0.25, 0.25]) {
    const stand = part(track, new BoxGeometry(0.04, 0.26, 0.04), COLOURS.metal);
    stand.position.set(x, 0.13, 0);
    group.add(stand);
  }
  return group;
}

function buildGrating(track) {
  const group = new Group();
  const plate = part(track, new BoxGeometry(0.02, 0.3, 0.3), COLOURS.crystal);
  plate.position.set(0, AXIS_Y, 0);
  group.add(plate, ...buildStand(track));
  return group;
}

function buildCamera(track) {
  const group = new Group();
  group.position.x = 1.1;
  const body = part(track, new BoxGeometry(0.4, 0.34, 0.34), COLOURS.case);
  body.position.set(0, 0.2, 0);
  const holder = part(track, new BoxGeometry(0.02, 0.22, 0.26), COLOURS.black);
  holder.position.set(-0.21, 0.2, 0);
  group.add(body, holder);
  return group;
}

export function buildLamp(track) {
  const group = new Group();
  group.position.x = -1.2;
  const bulb = part(track, new SphereGeometry(0.13, 20, 14), COLOURS.crystal);
  bulb.material.transparent = true;
  bulb.material.opacity = 0.5;
  bulb.material.depthWrite = false;
  bulb.position.set(0, 0.34, 0);
  const filament = part(track, new BoxGeometry(0.08, 0.01, 0.01), FILAMENT);
  filament.position.set(0, 0.34, 0);
  const screw = part(track, new CylinderGeometry(0.05, 0.05, 0.1, 16), COLOURS.metal);
  screw.position.set(0, 0.17, 0);
  const socket = part(track, new BoxGeometry(0.16, 0.12, 0.16), COLOURS.case);
  socket.position.set(0, 0.06, 0);
  group.add(bulb, filament, screw, socket);
  return group;
}

function buildLens(track) {
  const group = new Group();
  const lensGeometry = new SphereGeometry(0.15, 24, 16);
  lensGeometry.scale(0.25, 1, 1);
  const lens = part(track, lensGeometry, COLOURS.crystal);
  lens.material.transparent = true;
  lens.material.opacity = 0.4;
  lens.material.depthWrite = false;
  lens.position.set(0, AXIS_Y, 0);
  group.add(lens, ...buildStand(track));
  return group;
}

export function spectrumBench(track) {
  const table = buildTable(track);
  const tube = buildTube(track);
  const grating = buildGrating(track);
  const camera = buildCamera(track);
  const lamp = buildLamp(track);
  const lens = buildLens(track);
  lamp.visible = false;
  lens.visible = false;
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, tube, grating, camera, lamp, lens, hemisphere, sun],
    targets: { source: tube, sample: grating, detector: camera },
    variants: { 'incandescent-lamp': lamp, 'simple-lens': lens },
  };
}
