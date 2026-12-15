import { benchLights, buildCavity, buildTable } from '../bench-models.js';
import { buildDetector } from '../bench-detector.js';

export function blackbodyBench(track) {
  const table = buildTable(track);
  const cavity = buildCavity(track);
  const detector = buildDetector(track);
  const [hemisphere, sun] = benchLights();
  return {
    parts: [table, cavity, detector, hemisphere, sun],
    targets: { source: cavity, detector },
  };
}
