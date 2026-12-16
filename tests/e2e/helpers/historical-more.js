import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { openChapter4, playToVerdict } from './ch04.js';
import { expectStage, screen, waitForGame } from './game.js';
import { playHypothesis } from './journey.js';
import { legendParams } from './historical.js';
import { shown } from './terms.js';

export async function reachChapter1Verdict(page, depth) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap(`[data-depth="${depth}"]`);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playHypothesis(page, depth, 'planck', 'line');
}

export async function reachChapter4Verdict(page, depth) {
  await openChapter4(page);
  await page.tap(`[data-depth="${depth}"]`);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, depth, 'bohr', 'lines');
}

export async function ch01LegendText(page, point) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = JSON.parse(
    readFileSync(new URL(`../../../i18n/ch01.${lang}.json`, import.meta.url), 'utf8'),
  );
  const params = await legendParams(page, point);
  return shown(
    await page.evaluate(
      async ({ lang, dictionary, params }) => {
        const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
        const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
        return t('ch01.historical', { depth: 'researcher', params });
      },
      { lang, dictionary, params },
    ),
  );
}

export async function expectMarks(page, points) {
  await expect(page.locator('.chart-point:has(polygon)')).toHaveCount(0);
  for (const point of points) {
    const mark = page.locator(`svg [data-historical="${point.id}"]`);
    await expect(mark).toHaveCount(1);
    await expect(mark).toHaveAttribute('data-value', String(point.value));
    await expect(mark).toHaveAttribute('data-axis', point.axis);
  }
}

export async function expectLegends(page, texts) {
  const legends = page.locator('.legend-historical');
  await expect(legends).toHaveCount(texts.length);
  await Promise.all(texts.map((text, index) => expect(legends.nth(index)).toHaveText(text)));
}

const centre = (box, axis) => (axis === 'x' ? box.x + box.width / 2 : box.y + box.height / 2);

async function tickCentres(chart, axis) {
  const anchor = axis === 'x' ? 'middle' : 'end';
  const ticks = chart.locator(`.chart-tick[text-anchor="${anchor}"]`);
  const texts = await ticks.allTextContents();
  const boxes = await Promise.all(texts.map((_, index) => ticks.nth(index).boundingBox()));
  return texts
    .map((text, index) => ({ value: parseFloat(text.replace(',', '.')), at: centre(boxes[index], axis) }))
    .filter(({ value }) => Number.isFinite(value));
}

function tickAt(ticks, value) {
  const tick = ticks.find((candidate) => candidate.value === value);
  expect(tick, `tick ${value}`).toBeDefined();
  return tick.at;
}

const tipBox = (chart, id) => chart.locator(`[data-historical="${id}"] polygon`).boundingBox();

export async function expectXTipBetween(chart, id, from, to) {
  const tip = await tipBox(chart, id);
  const plot = await chart.boundingBox();
  const ticks = await tickCentres(chart, 'x');
  const tipX = centre(tip, 'x');
  expect(tipX).toBeGreaterThan(tickAt(ticks, from));
  expect(tipX).toBeLessThan(tickAt(ticks, to));
  expect(tip.y + tip.height).toBeLessThan(plot.y + plot.height / 2);
}

export async function expectMarkInsidePlot(chart, id) {
  const mark = await chart.locator(`[data-historical="${id}"] polygon`).boundingBox();
  const yAxis = await chart.locator('.chart-axis').first().boundingBox();
  expect(mark.y).toBeGreaterThanOrEqual(yAxis.y - 2);
}

export async function expectYTipBetween(chart, id, value) {
  const tip = await tipBox(chart, id);
  const plot = await chart.boundingBox();
  const ticks = await tickCentres(chart, 'y');
  const values = ticks.map((tick) => tick.value);
  const below = Math.max(...values.filter((v) => v < value));
  const above = Math.min(...values.filter((v) => v > value));
  const tipY = centre(tip, 'y');
  expect(tipY).toBeGreaterThan(tickAt(ticks, above));
  expect(tipY).toBeLessThan(tickAt(ticks, below));
  expect(centre(tip, 'x')).toBeGreaterThan(plot.x);
  expect(centre(tip, 'x')).toBeLessThan(plot.x + plot.width);
  expect(tipY).toBeGreaterThan(plot.y);
  expect(tipY).toBeLessThan(plot.y + plot.height);
}
