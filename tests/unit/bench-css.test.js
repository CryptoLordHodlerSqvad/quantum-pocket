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

test('.bench-slot and .bench-tool have a fixed 64px minimum height', () => {
  assert.ok(ruleBody(benchCss, '.bench-slot').includes('min-height: 64px'));
  assert.ok(ruleBody(benchCss, '.bench-tool').includes('min-height: 64px'));
});

test('reduced motion keeps the hint visible as a solid border', () => {
  const body = ruleBody(benchCss, ":root[data-motion='reduce'] .bench-tool.hint");
  assert.ok(body.includes('border: 3px solid var(--accent)'));
});

test('#bench-status is visually hidden with clip-path but kept for screen readers', () => {
  const body = ruleBody(benchCss, '#bench-status');
  assert.ok(body.includes('clip-path'));
  assert.ok(body.includes('position: absolute'));
});

test('.bench-stage has a 136px floor and anchors the absolute canvas', () => {
  const body = ruleBody(benchCss, '.bench-stage');
  assert.ok(body.includes('min-height: clamp(136px, 100svh - 504px, 320px)'));
  assert.ok(body.includes('position: relative'));
  assert.ok(ruleBody(benchCss, '.bench-stage #scene').includes('position: absolute'));
});

test('.bench-body is pushed to the bottom by its top margin', () => {
  assert.ok(ruleBody(benchCss, '.bench-body').includes('margin-top: auto'));
});

test('the drawer title is visually hidden with the status', () => {
  assert.ok(benchCss.includes('.bench-drawer-title, #bench-status {'));
  assert.ok(ruleBody(benchCss, '#bench-status').includes('clip-path'));
});
