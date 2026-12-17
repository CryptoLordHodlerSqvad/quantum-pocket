import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../../css/${name}`, import.meta.url), 'utf8');
const timeline = read('timeline.css');
const theme = read('theme.css');
const details = read('details.css');
const home = read('home.css');

function ruleOf(css, selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing rule ${selector}`);
  return css.slice(start, css.indexOf('}', start) + 1);
}

test('timeline cards are dashed paper with a surface and a shadow', () => {
  const rule = ruleOf(timeline, '#timeline .timeline-card');
  for (const part of ['dashed', 'var(--surface)', 'var(--shadow)', 'var(--radius)']) {
    assert.ok(rule.includes(part), part);
  }
});

test('finished cards have a solid border', () => {
  assert.ok(ruleOf(timeline, "#timeline .timeline-card[data-status='done']").includes('solid'));
});

test('cards being played and the recommended card wear the accent border and button shadow', () => {
  for (const selector of ["#timeline .timeline-card[data-status='again']", '#timeline .timeline-card.recommended']) {
    const rule = ruleOf(timeline, selector);
    assert.ok(rule.includes('solid var(--accent)'), selector);
    assert.ok(rule.includes('var(--shadow-button)'), selector);
  }
  assert.ok(ruleOf(timeline, '#timeline .timeline-card.recommended').includes('timeline-breathe'));
});

test('the done rule comes before the recommended rule', () => {
  assert.ok(
    timeline.indexOf("#timeline .timeline-card[data-status='done']") <
      timeline.indexOf('#timeline .timeline-card.recommended {'),
  );
});

test('the shared year stamp uses the mono font, the accent and currentColor', () => {
  const start = theme.indexOf('.timeline-year, #chapter #chapter-year {');
  assert.notEqual(start, -1);
  const rule = theme.slice(start, theme.indexOf('}', start) + 1);
  for (const part of ['var(--font-mono)', 'var(--accent)', 'currentColor', 'rotate(-4deg)']) {
    assert.ok(rule.includes(part), part);
  }
});

test('the main action uses the Story font', () => {
  assert.ok(ruleOf(theme, '#main-action, #chapter-action').includes('font-family: var(--font)'));
});

test('the chapter year in details.css only sets its margin', () => {
  const rule = ruleOf(details, '#chapter #chapter-year');
  assert.equal(rule.includes('color'), false);
  assert.equal(rule.includes('font-family'), false);
  assert.equal(rule.includes('border'), false);
});

test('the home paper reaches the edges and the controls use the shared tokens', () => {
  const shell = ruleOf(home, '#shell-menu');
  assert.ok(shell.includes('min-height: 100svh'));
  assert.ok(shell.includes('var(--bottom-chrome)'));
  assert.ok(ruleOf(home, '#lang-toggle').includes('var(--radius)'));
  assert.ok(ruleOf(timeline, '.timeline-met button').includes('var(--radius)'));
});

test('no hex colour in the home, timeline and details styles', () => {
  const hex = /:\s*[^;{}]*#[0-9a-fA-F]{3,8}\b/;
  for (const css of [home, timeline, details]) {
    assert.equal(hex.test(css), false);
  }
  assert.equal(/:\s*[^;{}]*#[0-9a-fA-F]{3,8}\b/.test('color: #fff;'), true);
});
