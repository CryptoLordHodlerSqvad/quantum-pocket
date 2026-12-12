import { DirectionalLight, HemisphereLight } from 'three';
import { buildCavity, buildTable } from '../bench-models.js';
import { buildDetector } from '../bench-detector.js';

export function blackbodyBench(track) {
  const table = buildTable(track);
  const cavity = buildCavity(track);
  const detector = buildDetector(track);
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  return {
    parts: [table, cavity, detector, hemisphere, sun],
    targets: { source: cavity, detector },
  };
}
