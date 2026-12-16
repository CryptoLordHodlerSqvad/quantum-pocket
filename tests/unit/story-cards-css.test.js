import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../../css/${name}`, import.meta.url), 'utf8');
const theme = read('theme.css');
const details = read('details.css');

function ruleOf(css, selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing rule ${selector}`);
  return css.slice(start, css.indexOf('}', start) + 1);
}

const cardSelector = '[data-style] .chapter-card,\n[data-style] .chapter-history';

test('story cards and history entries sit on the paper surface with the shared radius and shadow', () => {
  const rule = ruleOf(details, cardSelector);
  for (const part of ['var(--surface)', 'var(--radius)', 'var(--shadow)', 'border-width: 2px']) {
    assert.ok(rule.includes(part), part);
  }
});

test('story card border style and colour stay in theme.css', () => {
  const rule = ruleOf(details, cardSelector);
  assert.equal(rule.includes('border-style'), false);
  assert.equal(rule.includes('border-color'), false);
});

test('story sources use the typewriter face', () => {
  assert.ok(ruleOf(details, '[data-style] .chapter-source').includes('var(--font-mono)'));
});

test('story stamps share the year stamp shape without an animation of their own', () => {
  const rule = ruleOf(details, '#chapter[data-style] .chapter-stamp');
  assert.ok(rule.includes('border-width: 2px'));
  assert.ok(rule.includes('var(--radius)'));
  assert.equal(rule.includes('animation'), false);
});

test('discarded cards keep the dashed border and the reduced-motion stamp rule', () => {
  assert.ok(theme.includes('.chapter-card.discarded { border-style: dashed; }'));
  assert.ok(theme.includes(":root[data-motion='reduce'] #chapter .chapter-stamp"));
});

test('discarded cards never fade', () => {
  const opacities = ruleOf(theme, '.discarded').match(/opacity:\s*[^;}]+/g) ?? [];
  for (const value of opacities) {
    assert.equal(value.replace(/\s+/g, ' ').trim(), 'opacity: 1');
  }
});
