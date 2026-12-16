import { angularDensity } from '../engine/wave-packet.js';
import { kind as plate } from './ch04.js';

export const PACKET_RANGE_TOP = 1.4;
export const COMPACT_SHARE = 0.9;
const DEG = Math.PI / 180;
const PLATE_LAWS = { schrodinger: 'bohr' };

export function stepShape(experiment) {
  if (experiment.plate) return 'plate';
  if (experiment.packet) return 'packet';
  return null;
}

export function packetAngles(experiment) {
  const { angles } = experiment.packet;
  return Array.from({ length: angles }, (_, i) => -180 + (i * 360) / angles);
}

export function packetDensity(experiment, turns, deg) {
  return angularDensity(experiment.packet.system, experiment.packet, turns, deg * DEG);
}

function packetStart(experiment) {
  return Math.max(...packetAngles(experiment).map((deg) => packetDensity(experiment, 0, deg)));
}

function plateLaw(law) {
  return PLATE_LAWS[law] ?? law;
}

function packetPoints(chapter) {
  const { experiment } = chapter;
  return packetAngles(experiment).map((deg) => ({
    x: deg,
    y: packetDensity(experiment, experiment.packet.turns, deg),
    sigma: 0,
  }));
}

function packetCurve(chapter, formula, xs) {
  if (formula !== 'compact') return [];
  return xs.map((x) => ({ x, y: packetDensity(chapter.experiment, 0, x) }));
}

function packetJudge(chapter, measured, formula) {
  const start = packetStart(chapter.experiment);
  const peak = Math.max(...measured.map((point) => point.y));
  return {
    holds: formula === 'compact' && peak >= COMPACT_SHARE * start,
    worst: { peak, start, share: peak / start },
  };
}

export const stepKinds = Object.freeze({
  plate: {
    points: (chapter, seed) => plate.points(chapter, seed),
    curve: (chapter, law, xs) => plate.curve(chapter, plateLaw(law), xs),
    judge: (chapter, measured, law) => plate.judge(chapter, measured, plateLaw(law)),
    domain: (chapter) => plate.domain(chapter),
    range: () => plate.range(),
  },
  packet: {
    points: (chapter) => packetPoints(chapter),
    curve: (chapter, formula, xs) => packetCurve(chapter, formula, xs),
    judge: (chapter, measured, formula) => packetJudge(chapter, measured, formula),
    domain: () => [-180, 180],
    range: () => [0, PACKET_RANGE_TOP],
  },
});
