import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ladderLevels, jumpOf, orbitRadii } from '../../src/chapters/ch04-levels.js';
import { ladderSvg, orbitsSvg } from '../../src/ui/ch04-ladder.js';
import { formatTimes } from '../../src/ui/predict-axis.js';

const golden = JSON.parse(readFileSync(new URL('../physics/golden.json', import.meta.url), 'utf8'));
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

function near(actual, expected, tolerance) {
  const scale = Math.max(Math.abs(expected), Number.EPSILON);
  assert.ok(Math.abs(actual - expected) <= tolerance * scale, `${actual} vs ${expected}`);
}

function fakeElement(tag) {
  return {
    tag,
    attributes: {},
    children: [],
    textContent: '',
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
  };
}

const fakeDocument = {
  createElementNS: (_ns, tag) => fakeElement(tag),
};

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function nodesWithClass(node, name) {
  const own = (node.attributes.class ?? '').split(' ').includes(name) ? [node] : [];
  return [...own, ...node.children.flatMap((child) => nodesWithClass(child, name))];
}

function allNodes(node) {
  return [node, ...node.children.flatMap(allNodes)];
}

test('ladderLevels has at least six levels and grows with the top level', () => {
  assert.equal(ladderLevels(3).length, 6);
  assert.equal(ladderLevels(9).length, 9);
});

test('ladder level 1 is the ground energy and height 0', () => {
  const [ground] = ladderLevels(3);
  const expected = golden.hydrogen.ground_energy_reduced_mass;
  near(ground.energy, expected.value, expected.tolerance.relative);
  assert.equal(ground.height, 0);
});

test('ladder heights grow with n and stay below 1', () => {
  const heights = ladderLevels(9).map((level) => level.height);
  heights.forEach((height, index) => {
    assert.ok(height < 1);
    if (index > 0) assert.ok(height > heights[index - 1]);
  });
});

test('jumpOf(3, 2) wavelength matches the Balmer alpha line', () => {
  const expected = golden.hydrogen.balmer_vacuum_reduced_mass.cases.find((c) => c.n === 3);
  const tolerance = golden.hydrogen.balmer_vacuum_reduced_mass.tolerance.absolute;
  assert.ok(Math.abs(jumpOf(3, 2).nm - expected.value) <= tolerance);
});

test('energy times wavelength is hc for every jump to level 2', () => {
  const reference = jumpOf(3, 2).energy * jumpOf(3, 2).nm;
  for (let upper = 3; upper <= 9; upper += 1) {
    const jump = jumpOf(upper, 2);
    near(jump.energy * jump.nm, reference, 1e-12);
  }
});

test('orbit radii grow as n squared and the outer one is 1', () => {
  const orbits = orbitRadii(5);
  const first = orbits[0].pm;
  for (const { n, pm } of orbits) near(pm / first, n * n, 1e-12);
  assert.equal(orbits.at(-1).r, 1);
});

test('ladderSvg for 5 to 2 draws six levels and the jump label', () => {
  const svg = ladderSvg(fakeDocument, t, { upper: 5, lower: 2, lang: 'en' });
  assert.equal(nodesWithClass(svg, 'ladder-level').length, 6);
  const expected = t('ch04.jump', {
    params: {
      upper: 5,
      lower: 2,
      energy: formatTimes('en', jumpOf(5, 2).energy, 2),
      nm: formatTimes('en', jumpOf(5, 2).nm, 1),
    },
  });
  assert.equal(svg.attributes['aria-label'], expected);
});

function levelLabelTexts(svg) {
  return allNodes(svg)
    .filter((node) => node.tag === 'text')
    .map((node) => node.textContent)
    .filter((text) => text.startsWith('ch04.level'));
}

test('ladderSvg labels the ground level with the two levels of the jump', () => {
  const svg = ladderSvg(fakeDocument, t, { upper: 5, lower: 2, lang: 'en' });
  const labels = levelLabelTexts(svg);
  assert.deepEqual(labels, [1, 2, 5].map((n) => t('ch04.level', { params: { n } })));
  const energies = allNodes(svg).filter((node) => node.textContent.startsWith('ch04.energy'));
  assert.equal(energies.length, 3);
});

test('ladderSvg for 2 to 1 labels levels 1 and 2 only', () => {
  const svg = ladderSvg(fakeDocument, t, { upper: 2, lower: 1, lang: 'en' });
  assert.deepEqual(levelLabelTexts(svg), [1, 2].map((n) => t('ch04.level', { params: { n } })));
});

test('orbitsSvg for 5 to 2 draws five orbits and the label', () => {
  const svg = orbitsSvg(fakeDocument, t, { upper: 5, lower: 2 });
  assert.equal(nodesWithClass(svg, 'orbit').length, 5);
  assert.ok(allNodes(svg).some((node) => node.textContent === 'ch04.orbitsLabel{}'));
});

test('index.html links the spectrum stylesheet', () => {
  assert.ok(html.includes('href="./css/spectrum.css"'));
});
