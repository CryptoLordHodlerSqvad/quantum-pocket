import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createTranslator } from '../../src/i18n/t.js';
import { HYDROGEN, vacuumWavelengthNm } from '../../src/engine/hydrogen.js';
import { answer as answerCh01 } from '../../src/chapters/ch01.js';
import {
  answer as answerCh02,
  energyAt,
  frequencyTHz,
  points as pointsCh02,
  sampleWorkFunction,
} from '../../src/chapters/ch02.js';
import {
  answer as answerCh03,
  isBack,
  MILLION,
  scatterings,
  total as totalCh03,
} from '../../src/chapters/ch03.js';
import { answer as answerCh04, points as pointsCh04 } from '../../src/chapters/ch04.js';
import {
  answer as answerCh05,
  points as pointsCh05,
  separationMm,
} from '../../src/chapters/ch05.js';
import {
  answer as answerCh06,
  peakOf,
  points as pointsCh06,
  shiftedLine,
} from '../../src/chapters/ch06.js';
import { answer as answerCh07 } from '../../src/chapters/ch07.js';
import { runReadings, scanPeaks } from '../../src/chapters/ch07-scan.js';
import { answer as answerCh08, countBeyond, measure } from '../../src/chapters/ch08.js';
import { answer as answerCh09, measurements } from '../../src/chapters/ch09.js';
import { outcomeOf } from '../../src/chapters/outcome.js';
import { outcomeText } from '../../src/ui/outcome-line.js';

const load = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const readJson = (path) => JSON.parse(load(path));
const chapterData = (n) => readJson(`../../data/chapters/ch${String(n).padStart(2, '0')}.json`);
const [ch01, ch02, ch03, ch04, ch05, ch06, ch07, ch08, ch09] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(
  chapterData,
);
const SEED = 7;
const noHolds = () => false;
const near = (actual, expected) =>
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    `${actual} != ${expected}`,
  );

const t = createTranslator({
  dictionaries: {
    en: {
      ...readJson('../../i18n/ui.en.json'),
      ...readJson('../../i18n/ch04.en.json'),
      ...readJson('../../i18n/ch08.en.json'),
    },
  },
  lang: 'en',
  fallback: 'en',
  onMissing: () => {},
});

test('ch02 answer is the energy of the light nearest the predicted wavelength', () => {
  const result = answerCh02(ch02, pointsCh02(ch02, SEED));
  near(result.value, energyAt(frequencyTHz(ch02.prediction.axis.wavelength), sampleWorkFunction(ch02)));
  assert.equal(result.error, null);
  assert.deepEqual(result.params, {});
});

test('ch03 answer is the back-scatter rate per million with Poisson error', () => {
  const hits = scatterings(ch03, SEED);
  const count = hits.filter((hit) => isBack(ch03, hit)).length;
  const result = answerCh03(ch03, hits);
  near(result.value, (count * MILLION) / totalCh03(ch03));
  near(result.error, (Math.sqrt(count) * MILLION) / totalCh03(ch03));
});

test('ch04 answer is the wavelength of the predicted Balmer line', () => {
  const result = answerCh04(ch04, pointsCh04(ch04, SEED));
  near(result.value, vacuumWavelengthNm(6, ch04.experiment.series, HYDROGEN));
  assert.equal(result.error, null);
});

test('ch04 answer is null without a point on the predicted line', () => {
  assert.equal(answerCh04(ch04, []), null);
});

test('ch05 answer is the trace separation with no error', () => {
  assert.deepEqual(answerCh05(ch05, pointsCh05(ch05, SEED)), {
    value: separationMm(ch05),
    error: null,
    params: {},
  });
});

test('ch05 answer is null for an empty trace', () => {
  assert.equal(answerCh05(ch05, []), null);
});

test('ch06 answer is the peak wavelength at the predicted angle', () => {
  const points = pointsCh06(ch06, SEED);
  const result = answerCh06(ch06, points);
  near(result.value, peakOf(points).x);
  assert.equal(result.error, null);
  assert.deepEqual(result.params, { angle: 90 });
  assert.ok(Math.abs(result.value - shiftedLine(ch06, 90)) <= 0.5);
});

test('ch06 answer is null for an empty scan', () => {
  assert.equal(answerCh06(ch06, []), null);
});

test('ch07 answer is the peak colatitude at the 54 V reading', () => {
  const readings = runReadings(ch07, SEED);
  const peak = scanPeaks(ch07, readings).find((p) => p.voltage === 54);
  assert.deepEqual(answerCh07(ch07, readings), {
    value: peak.x,
    error: null,
    params: { voltage: 54 },
  });
});

test('ch08 answer is the count beyond the radius with binomial error', () => {
  const radii = measure(ch08, SEED);
  const n = radii.length;
  const b = countBeyond(ch08, radii);
  const result = answerCh08(ch08, radii);
  assert.equal(result.value, b);
  near(result.error, Math.sqrt((b * (n - b)) / n));
  assert.deepEqual(result.params, { radius: 53, count: 100 });
});

test('ch09 answer is the track length above the plate', () => {
  assert.deepEqual(answerCh09(ch09, measurements(ch09)), {
    value: ch09.experiment.trackAboveCm,
    error: null,
    params: {},
  });
});

test('ch09 answer is null without a length', () => {
  const withoutLength = measurements(ch09).filter((m) => m.id !== 'length');
  assert.equal(answerCh09(ch09, withoutLength), null);
});

test('ch01 answer finds the point within a micro-kelvin of the predicted temperature', () => {
  const points = [{ temperature: 1673.15 + 1e-9, value: 1, sigma: 0.01 }];
  assert.equal(answerCh01(ch01, points).value, 1);
});

test('ch01 answer is null for a point one kelvin away', () => {
  assert.equal(answerCh01(ch01, [{ temperature: 1674.15, value: 1, sigma: 0.01 }]), null);
});

test('an exact answer gives a number outcome with null error and no within', () => {
  const answer = { value: 410.3, error: null, params: {} };
  assert.deepEqual(
    outcomeOf({ chapter: ch04, ghost: { mark: { value: 410 } }, answer, holdsFor: noHolds }),
    { kind: 'number', predicted: 410, measured: 410.3, error: null, within: null, params: {} },
  );
});

test('ch04 exact outcome reads its own sentence without the error bar', () => {
  const chapter = {
    ...ch04,
    id: 'ch04',
    prediction: { ...ch04.prediction, axis: { ...ch04.prediction.axis, decimals: 1 } },
  };
  const answer = { value: 410.3, error: null, params: {} };
  const outcome = outcomeOf({ chapter, ghost: { mark: { value: 410.0 } }, answer, holdsFor: noHolds });
  const text = outcomeText(t, chapter, outcome, 'en');
  assert.equal(text, t('ch04.outcome', { params: { predicted: '410.0', measured: '410.3' } }));
  assert.ok(!text.includes(t('chapter.outcome.within')));
  assert.ok(!text.includes(t('chapter.outcome.outside')));
});

test('ch08 outcome with an error ends with the within or outside sentence', () => {
  const chapter = { ...ch08, id: 'ch08' };
  const answer = answerCh08(chapter, measure(chapter, SEED));
  const outcome = outcomeOf({ chapter, ghost: { mark: { value: 50 } }, answer, holdsFor: noHolds });
  const sentence = outcome.within ? 'chapter.outcome.within' : 'chapter.outcome.outside';
  assert.ok(outcomeText(t, chapter, outcome, 'en').endsWith(t(sentence)));
});

test('a choice outcome with no matching choice gives no text', () => {
  const outcome = { kind: 'choice', hypothesis: 'no-such-choice', agrees: true };
  assert.equal(outcomeText(t, ch01, outcome, 'en'), null);
});
