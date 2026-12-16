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

test('.bench-slot and .bench-tool keep a 4.5rem minimum height', () => {
  for (const selector of ['.bench-slot', '.bench-tool']) {
    const body = ruleBody(benchCss, selector);
    assert.ok(body.includes('min-height: 4.5rem'));
    assert.ok(!/(^|[^-])height:\s*4\.5rem/.test(body));
  }
});

test('reduced motion shows the drawer hint as a dashed outline that leaves the border alone', () => {
  const body = ruleBody(benchCss, ":root[data-motion='reduce'] .bench-tool.hint");
  assert.ok(body.includes('outline: 2px dashed var(--accent)'));
  assert.ok(body.includes('outline-offset: 2px'));
  assert.ok(!body.includes('border'));
});

test('#bench-status is visually hidden with clip-path but kept for screen readers', () => {
  const body = ruleBody(benchCss, '#bench-status');
  assert.ok(body.includes('clip-path'));
  assert.ok(body.includes('position: absolute'));
});

test('.bench-stage has a fixed clamped height and anchors the absolute canvas', () => {
  const body = ruleBody(benchCss, '.bench-stage');
  assert.ok(body.includes('height: clamp(128px, 100svh - 512px, 320px)'));
  assert.ok(body.includes('flex: 0 0 auto'));
  assert.ok(body.includes('position: relative'));
  assert.ok(ruleBody(benchCss, '.bench-stage #scene').includes('position: absolute'));
});

test('.bench-body hangs from the top (no auto margin)', () => {
  assert.ok(!ruleBody(benchCss, '.bench-body').includes('margin-top: auto'));
});

test('the drawer title is visually hidden with the status', () => {
  assert.ok(benchCss.includes('.bench-drawer-title, #bench-status {'));
  assert.ok(ruleBody(benchCss, '#bench-status').includes('clip-path'));
});

test('names are never clamped and the hint reserves two lines', () => {
  assert.ok(!benchCss.includes('line-clamp'));
  assert.ok(ruleBody(benchCss, '#chapter .bench-hint').includes('min-height: 39px'));
});

test('the status is styled by its id only: no dead .bench-status class rule', () => {
  assert.ok(!benchCss.includes('.bench-status'));
});
