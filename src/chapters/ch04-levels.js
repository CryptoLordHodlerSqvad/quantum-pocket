import { energyEv, vacuumWavelengthNm, HYDROGEN } from '../engine/hydrogen.js';
import { orbitRadiusPm } from '../engine/bohr.js';

export const LADDER_MIN_TOP = 6;

const GROUND_ENERGY_EV = energyEv(1, HYDROGEN);

/** Levels 1 to max(upper, LADDER_MIN_TOP); height 0 at the ground level, towards 1 at zero energy. */
export function ladderLevels(upper) {
  const top = Math.max(upper, LADDER_MIN_TOP);
  return Array.from({ length: top }, (_, index) => {
    const n = index + 1;
    const energy = energyEv(n, HYDROGEN);
    return { n, energy, height: 1 - energy / GROUND_ENERGY_EV };
  });
}

/** The jump from level upper to level lower: energy in eV and vacuum wavelength in nm. */
export function jumpOf(upper, lower) {
  return {
    upper,
    lower,
    energy: energyEv(upper, HYDROGEN) - energyEv(lower, HYDROGEN),
    nm: vacuumWavelengthNm(upper, lower, HYDROGEN),
  };
}

/** Bohr orbits n = 1 to upper; r is the radius relative to the orbit upper. */
export function orbitRadii(upper) {
  const outer = orbitRadiusPm(upper, HYDROGEN);
  return Array.from({ length: upper }, (_, index) => {
    const n = index + 1;
    const pm = orbitRadiusPm(n, HYDROGEN);
    return { n, pm, r: pm / outer };
  });
}

/** The explore series with that id; RangeError when unknown. */
export function seriesOf(chapter, id) {
  const series = chapter.explore.series.find((s) => s.id === id);
  if (!series) throw new RangeError(`unknown series ${id}`);
  return series;
}

/** Id of the series the experiment shows (its lower level is experiment.series). */
export function startSeries(chapter) {
  return chapter.explore.series.find((s) => s.lower === chapter.experiment.series).id;
}

export function upperBounds(chapter, lower) {
  return { min: lower + 1, max: chapter.explore.upper.max };
}

export function clampUpper(chapter, lower, upper) {
  const { min, max } = upperBounds(chapter, lower);
  return Math.min(max, Math.max(min, Math.round(upper)));
}

/** Where a wavelength in nm falls against the visible range [min, max]. */
export function regionOf(nm, visible) {
  if (nm < visible[0]) return 'ultraviolet';
  if (nm > visible[1]) return 'infrared';
  return 'visible';
}

export function lineKey(lower, upper) {
  return `${lower}-${upper}`;
}

const CHALLENGE_TESTS = {
  visibleLines: ({ challenge, seen }) => seen.size >= challenge.count,
  balmerBelowVisible: ({ balmer, nm, visible }) => balmer && nm < visible[0],
  nearSeriesLimit: ({ balmer, nm, lower, challenge }) =>
    balmer && nm - vacuumWavelengthNm(Infinity, lower, HYDROGEN) <= challenge.withinNm,
};

/** Ids of the explore challenges satisfied by the jump upper -> lower. */
export function challengesDone({ chapter, lower, upper, seen, visible }) {
  const balmer = lower === chapter.experiment.series;
  const nm = vacuumWavelengthNm(upper, lower, HYDROGEN);
  return chapter.explore.challenges
    .filter((challenge) => {
      const test = CHALLENGE_TESTS[challenge.type];
      if (!test) throw new RangeError(`unknown challenge type ${challenge.type}`);
      return test({ challenge, seen, visible, balmer, nm, lower });
    })
    .map((challenge) => challenge.id);
}

/** Picker state after a tap on line n: a new line opens its ladder, the same line toggles ladder and orbits. */
export function nextDrawing(picked, n) {
  if (picked.line !== n) return { line: n, drawing: 'ladder' };
  return { line: n, drawing: picked.drawing === 'ladder' ? 'orbits' : 'ladder' };
}
