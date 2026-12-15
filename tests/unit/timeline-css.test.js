import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../css/timeline.css', import.meta.url), 'utf8');
const ui = {
  it: JSON.parse(readFileSync(new URL('../../i18n/ui.it.json', import.meta.url), 'utf8')),
  en: JSON.parse(readFileSync(new URL('../../i18n/ui.en.json', import.meta.url), 'utf8')),
};

function ruleOf(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing rule ${selector}`);
  return css.slice(start, css.indexOf('}', start) + 1);
}

test('timeline card height follows its content', () => {
  assert.equal(ruleOf('#timeline .timeline-card').includes('min-height'), false);
});

test('current stage is shown by tint and outline, not opacity', () => {
  const rule = ruleOf('.timeline-step.current');
  assert.equal(rule.includes('opacity'), false);
  assert.ok(rule.includes('box-shadow'));
  assert.ok(rule.includes('35%'));
});

test('timeline segments are 6px tall', () => {
  assert.ok(ruleOf('.timeline-step').includes('height: 6px'));
});

test('resume key is gone from both languages', () => {
  assert.equal('timeline.resume' in ui.it, false);
  assert.equal('timeline.resume' in ui.en, false);
});
