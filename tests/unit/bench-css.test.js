import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const chapterCss = await readFile(new URL('css/chapter.css', root), 'utf8');
const benchCss = await readFile(new URL('css/bench.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('#chapter-stage is a flex column so the bench can sit at the bottom', () => {
  assert.ok(ruleBody(chapterCss, '#chapter-stage').includes('flex-direction: column'));
});

test('.bench-slot and .bench-tool have a fixed 112px minimum height', () => {
  assert.ok(ruleBody(benchCss, '.bench-slot').includes('min-height: 112px'));
  assert.ok(ruleBody(benchCss, '.bench-tool').includes('min-height: 112px'));
});

test('reduced motion keeps the hint visible as a solid border', () => {
  const block = benchCss.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*)\}/);
  assert.ok(block, 'reduced-motion block not found');
  assert.ok(block[1].includes('border: 3px solid var(--accent)'));
});

test('#bench-status is visually hidden with clip-path but kept for screen readers', () => {
  const body = ruleBody(benchCss, '#bench-status');
  assert.ok(body.includes('clip-path'));
  assert.ok(body.includes('position: absolute'));
});

test('.bench-stage has a 160px floor and anchors the absolute canvas', () => {
  const body = ruleBody(benchCss, '.bench-stage');
  assert.ok(body.includes('min-height: max(160px, 24svh)'));
  assert.ok(body.includes('position: relative'));
  assert.ok(ruleBody(benchCss, '.bench-stage #scene').includes('position: absolute'));
});

test('.bench-body is pushed to the bottom by its top margin', () => {
  assert.ok(ruleBody(benchCss, '.bench-body').includes('margin-top: auto'));
});
