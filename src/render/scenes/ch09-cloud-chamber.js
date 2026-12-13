import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  TorusGeometry,
} from 'three';
import { COLOURS, buildTable, part } from '../bench-models.js';

const HALF_PI = Math.PI / 2;
const CHAMBER_X = 0.2;
const CHAMBER_Y = 0.5;
const DRUM = 0.33;
const VELVET = 0x1b1d22;
const LEAD = 0x6b6f76;
const COPPER = 0xb87333;
const SKY = 0x1d2b53;
const RAY = 0xcfe3ff;
const ZINC = 0xdff3d0;

function lying(geometry) {
  geometry.rotateZ(HALF_PI);
  return geometry;
}

function placed(track, geometry, colour, x, y, z = 0) {
  const mesh = part(track, geometry, colour);
  mesh.position.set(x, y, z);
  return mesh;
}

function buildStand(track) {
  const post = placed(track, new BoxGeometry(0.06, CHAMBER_Y - DRUM, 0.06), COLOURS.metal, 0, (CHAMBER_Y - DRUM) / 2);
  const base = placed(track, new BoxGeometry(0.3, 0.03, 0.2), COLOURS.metal, 0, 0.015);
  return [post, base];
}

function buildChamber(track) {
  const group = new Group();
  group.position.x = CHAMBER_X;
  const back = placed(track, new CircleGeometry(DRUM, 32), VELVET, 0, CHAMBER_Y, -0.05);
  const rims = [0.05, -0.05].map((z) => placed(track, new TorusGeometry(DRUM, 0.02, 8, 32), COLOURS.metal, 0, CHAMBER_Y, z));
  const glass = placed(track, new CircleGeometry(DRUM - 0.01, 32), COLOURS.crystal, 0, CHAMBER_Y, 0.05);
  glass.material.transparent = true;
  glass.material.opacity = 0.25;
  glass.material.depthWrite = false;
  group.add(back, ...rims, glass, ...buildStand(track));
  return group;
}

function buildPlate(track) {
  const group = new Group();
  group.position.x = CHAMBER_X;
  const plate = placed(track, new BoxGeometry(0.6, 0.03, 0.08), LEAD, 0, CHAMBER_Y);
  const clamps = [-0.3, 0.3].map((x) => placed(track, new BoxGeometry(0.02, 0.05, 0.09), COLOURS.metal, x, CHAMBER_Y));
  group.add(plate, ...clamps);
  return group;
}

function buildMagnet(track) {
  const group = new Group();
  group.position.x = CHAMBER_X;
  const coils = [0.15, -0.15].map((z) => placed(track, new TorusGeometry(0.4, 0.06, 12, 32), COPPER, 0, CHAMBER_Y, z));
  const feet = [0.15, -0.15].map((z) => placed(track, new BoxGeometry(0.1, 0.06, 0.1), COLOURS.metal, 0, 0.03, z));
  group.add(...coils, ...feet);
  return group;
}

function buildCosmicRays(track) {
  const group = new Group();
  group.position.x = -1.1;
  const post = placed(track, new CylinderGeometry(0.02, 0.02, 0.8, 8), COLOURS.metal, 0, 0.4);
  const sky = placed(track, new CircleGeometry(0.18, 24), SKY, 0, 0.8);
  const rays = [
    [0.25, 0.62, 0],
    [0.37, 0.56, 0.05],
    [0.49, 0.5, -0.05],
  ].map(([x, y, z]) => {
    const ray = placed(track, new CylinderGeometry(0.006, 0.006, 0.5, 6), RAY, x, y, z);
    ray.rotation.z = 0.87;
    return ray;
  });
  group.add(post, sky, ...rays);
  return group;
}

function buildScreen(track) {
  const group = new Group();
  group.position.x = CHAMBER_X;
  const screen = placed(track, new BoxGeometry(0.5, 0.5, 0.02), ZINC, 0, CHAMBER_Y);
  group.add(screen, ...buildStand(track));
  return group;
}

function buildCounter(track) {
  const group = new Group();
  group.position.x = CHAMBER_X;
  const tube = placed(track, lying(new CylinderGeometry(0.05, 0.05, 0.5, 16)), COLOURS.metal, 0, CHAMBER_Y);
  const cap = placed(track, lying(new CylinderGeometry(0.052, 0.052, 0.04, 16)), COLOURS.black, 0.25, CHAMBER_Y);
  group.add(tube, cap, ...buildStand(track));
  return group;
}

export function cloudChamberBench(track) {
  const table = buildTable(track);
  const rays = buildCosmicRays(track);
  const plate = buildPlate(track);
  const chamber = buildChamber(track);
  const magnet = buildMagnet(track);
  const screen = buildScreen(track);
  const counter = buildCounter(track);
  screen.visible = false;
  counter.visible = false;
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, rays, plate, chamber, magnet, screen, counter, hemisphere, sun],
    targets: { source: rays, sample: plate, detector: chamber, accessory: magnet },
    variants: { 'zinc-sulphide-screen': screen, 'counter-alone': counter },
  };
}
