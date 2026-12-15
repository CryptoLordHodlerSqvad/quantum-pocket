import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const benchCss = await readFile(new URL('css/bench.css', root), 'utf8');
const stageJs = await readFile(new URL('src/ui/bench-stage.js', root), 'utf8');
const chapterBenchJs = await readFile(new URL('src/ui/chapter-bench.js', root), 'utf8');
const mainJs = await readFile(new URL('src/main.js', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('.bench-stage pans vertically and keeps its clamped height', () => {
  const body = ruleBody(benchCss, '.bench-stage');
  assert.ok(body.includes('touch-action: pan-y'));
  assert.ok(body.includes('height: clamp(128px, 100svh - 512px, 320px)'));
});

test('.bench-reset is absolutely placed and takes its 48px touch target from .bench-view-btn', () => {
  const body = ruleBody(benchCss, '.bench-reset');
  assert.ok(body.includes('position: absolute'));
  assert.ok(!body.includes('height'));
  assert.ok(ruleBody(benchCss, '.bench-view-btn').includes('height: 48px'));
});

test('the bench stage is not hidden from screen readers and wires the orbit and view', () => {
  assert.ok(!stageJs.includes('aria-hidden'));
  assert.ok(stageJs.includes('listenForOrbit'));
  assert.ok(stageJs.includes('createStageView'));
});

test('the reset button is labelled through i18n', () => {
  assert.ok(chapterBenchJs.includes("t('bench.resetView')"));
});

test('reduced motion is read from the motion setting', () => {
  assert.ok(mainJs.includes('reducedMotion: () => motion.reduced()'));
});
