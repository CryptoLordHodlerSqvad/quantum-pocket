import { BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight } from 'three';
import { COLOURS, buildTable, discGeometry, part } from '../bench-models.js';

const HALF_PI = Math.PI / 2;
const BEAM_Y = 0.22;

function buildLamp(track) {
  const group = new Group();
  group.position.x = -1.2;
  const housing = part(track, new BoxGeometry(0.45, 0.36, 0.36), COLOURS.case);
  housing.position.set(0, 0.18, 0);
  const monochromator = part(track, new BoxGeometry(0.3, 0.24, 0.3), COLOURS.metal);
  monochromator.position.set(0.35, 0.18, 0);
  const hole = part(track, discGeometry(0.05, 16), COLOURS.black);
  hole.position.set(0.226, BEAM_Y, 0);
  group.add(housing, monochromator, hole);
  return group;
}

function buildTube(track) {
  const group = new Group();
  const glassGeometry = new CylinderGeometry(0.18, 0.18, 0.6, 24);
  glassGeometry.rotateZ(HALF_PI);
  const glass = part(track, glassGeometry, COLOURS.crystal);
  glass.material.transparent = true;
  glass.material.opacity = 0.3;
  glass.material.depthWrite = false;
  glass.position.set(0, BEAM_Y, 0);
  const sample = part(track, discGeometry(0.12, 24), COLOURS.metal);
  sample.rotation.y = Math.PI;
  sample.position.set(-0.2, BEAM_Y, 0);
  group.add(glass, sample);
  for (const x of [-0.2, 0.2]) {
    const leg = part(track, new BoxGeometry(0.04, 0.06, 0.04), COLOURS.metal);
    leg.position.set(x, 0.03, 0);
    group.add(leg);
  }
  return group;
}

function buildCollector(track) {
  const group = new Group();
  group.position.x = 1.1;
  const box = part(track, new BoxGeometry(0.4, 0.34, 0.3), COLOURS.case);
  box.position.set(0, 0.17, 0);
  const dial = part(track, discGeometry(0.1, 24), COLOURS.crystal);
  dial.rotation.y = -HALF_PI;
  dial.position.set(0, 0.2, 0.151);
  const needle = part(track, new BoxGeometry(0.012, 0.09, 0.005), COLOURS.black);
  needle.position.set(0, 0.2, 0.156);
  const wire = part(track, new BoxGeometry(0.5, 0.015, 0.015), COLOURS.black);
  wire.position.set(-0.45, BEAM_Y, 0);
  group.add(box, dial, needle, wire);
  return group;
}

export function photoelectricBench(track) {
  const table = buildTable(track);
  const lamp = buildLamp(track);
  const tube = buildTube(track);
  const collector = buildCollector(track);
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, lamp, tube, collector, hemisphere, sun],
    targets: { source: lamp, sample: tube, detector: collector },
  };
}
