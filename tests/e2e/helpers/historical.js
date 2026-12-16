import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';

export function readChapter(id) {
  return JSON.parse(readFileSync(new URL(`../../../data/chapters/${id}.json`, import.meta.url), 'utf8'));
}

export function historicalChart(page, id) {
  return page.locator(`svg:has([data-historical="${id}"])`);
}

export async function setRange(page, selector, value) {
  await page.evaluate(
    ({ selector, value }) => {
      const range = document.querySelector(selector);
      range.value = String(value);
      range.dispatchEvent(new Event('input', { bubbles: true }));
    },
    { selector, value },
  );
}

export async function legendParams(page, point) {
  return page.evaluate((point) => {
    const lang = document.documentElement.lang;
    const fixed = new Intl.NumberFormat(lang, {
      minimumFractionDigits: point.decimals,
      maximumFractionDigits: point.decimals,
    });
    const plain = new Intl.NumberFormat(lang);
    const { source } = point;
    return {
      value: fixed.format(point.value),
      ...(typeof point.uncertainty === 'number' ? { error: fixed.format(point.uncertainty) } : {}),
      authors: source.authors,
      journal: source.journal,
      pages: source.pages,
      volume: String(source.volume),
      year: String(source.year),
      ...Object.fromEntries(Object.entries(point.at).map(([name, v]) => [name, plain.format(v)])),
    };
  }, point);
}

async function tickBox(chart, value) {
  const ticks = chart.locator('.chart-tick');
  const index = (await ticks.allTextContents()).findIndex((text) => parseFloat(text.replace(',', '.')) === value);
  expect(index, `tick ${value}`).toBeGreaterThanOrEqual(0);
  return ticks.nth(index).boundingBox();
}

const centre = (box, axis) => (axis === 'x' ? box.x + box.width / 2 : box.y + box.height / 2);

export async function expectTipBetween(page, id, { axis, from, to, side }) {
  const chart = historicalChart(page, id);
  const tip = await chart.locator(`[data-historical="${id}"] polygon`).boundingBox();
  const plot = await chart.boundingBox();
  const [a, b] = await Promise.all([tickBox(chart, from), tickBox(chart, to)]);
  const tipAt = axis === 'x' ? tip.x + tip.width / 2 : tip.y + tip.height / 2;
  expect(tipAt).toBeGreaterThan(Math.min(centre(a, axis), centre(b, axis)));
  expect(tipAt).toBeLessThan(Math.max(centre(a, axis), centre(b, axis)));
  if (side === 'top') expect(tip.y + tip.height).toBeLessThan(plot.y + plot.height / 2);
  else {
    const yAxis = await chart.locator('.chart-axis').first().boundingBox();
    expect(Math.abs(tip.x - yAxis.x)).toBeLessThanOrEqual(2);
  }
}
