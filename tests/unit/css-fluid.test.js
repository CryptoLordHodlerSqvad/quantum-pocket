import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const cssDir = new URL('../../css/', import.meta.url);
const BLOCK = /([^{}]+)\{([^{}]*)\}/g;
const FIXED = /(?:^|[;\s])(width|height)\s*:\s*(-?\d*\.?\d+)px\s*(?=;|$)/g;

const EXCEPTIONS = new Map([
  ['base.css | .qubit-bar | height', 'qubit probability bar, no text'],
  ['bell.css | .ch10-flash::before | width', 'flash marker, decorative pseudo-element'],
  ['bell.css | .ch10-flash::before | height', 'flash marker, decorative pseudo-element'],
  ['bell.css | .legend-wall::before | width', 'legend line sample, decorative pseudo-element'],
  ['bench.css | .bench-view-btn | width', 'icon-only view button, a 48 px square target'],
  ['bench.css | .bench-view-btn | height', 'icon-only view button, a 48 px square target'],
  ['bench.css | .bench-drawer-title, #bench-status | width', 'visually hidden for screen readers'],
  ['bench.css | .bench-drawer-title, #bench-status | height', 'visually hidden for screen readers'],
  ['chapter-header.css | #chapter:has(#explore-box) .chapter-header h1 | width', 'visually hidden for screen readers'],
  ['chapter-header.css | #chapter:has(#explore-box) .chapter-header h1 | height', 'visually hidden for screen readers'],
  ['characters.css | .character-portrait | width', 'portrait image'],
  ['characters.css | .character-portrait | height', 'portrait image'],
  ['compton.css | .ch06-dial | width', 'SVG dial drawing'],
  ['compton.css | .ch06-dial | height', 'SVG dial drawing'],
  ['diffraction.css | #ch07-scans li::before | width', 'legend line sample, decorative pseudo-element'],
  ['explore.css | #explore-colour | width', 'colour swatch disc, no text'],
  ['explore.css | #explore-colour | height', 'colour swatch disc, no text'],
  ['explore.css | .explore-marks | height', 'track of icon marks, no text'],
  ['explore.css | .explore-mark | width', 'icon mark'],
  ['explore.css | .explore-mark | height', 'icon mark'],
  ['explore.css | .explore-tick | width', 'tick mark'],
  ['explore.css | .explore-tick | height', 'tick mark'],
  ['interferometer.css | .ch11-cell::before | width', 'cell marker, decorative pseudo-element'],
  ['interferometer.css | .ch11-cell::before | height', 'cell marker, decorative pseudo-element'],
  ['interferometer.css | #ch11-traces li::before | width', 'legend line sample, decorative pseudo-element'],
  ['interferometer.css | .ch11-arms | width', 'SVG drawing of the arms'],
  ['interferometer.css | .ch11-arms | height', 'SVG drawing of the arms'],
  ['notebook-notes.css | #notebook-panel .notebook-page:not(.notebook-silhouette)::before, #notebook-panel .notebook-formula::before | width', 'tape strip, decorative pseudo-element'],
  ['notebook-notes.css | #notebook-panel .notebook-page:not(.notebook-silhouette)::before, #notebook-panel .notebook-formula::before | height', 'tape strip, decorative pseudo-element'],
  ['notebook.css | .notebook-icon | width', 'notebook icon'],
  ['notebook.css | .notebook-icon | height', 'notebook icon'],
  ['notebook.css | .notebook-dot | width', 'unread dot'],
  ['notebook.css | .notebook-dot | height', 'unread dot'],
  ['notebook.css | .visually-hidden | width', 'visually hidden for screen readers'],
  ['notebook.css | .visually-hidden | height', 'visually hidden for screen readers'],
  ['orbitals.css | .legend-radius::before | width', 'legend line sample, decorative pseudo-element'],
  ['photo.css | .light-swatch | width', 'colour swatch, no text'],
  ['photo.css | .light-swatch | height', 'colour swatch, no text'],
  ['predict.css | .predict-bar | height', 'bar column of the prediction; the label row is auto and the bar row (1fr) gives way to it'],
  ['predict.css | .predict-bar-fill | width', 'bar fill, no text'],
  ['spectrum.css | .ch04-swatch | width', 'colour swatch, no text'],
  ['spectrum.css | .ch04-swatch | height', 'colour swatch, no text'],
  ['switch.css | .switch-track | width', 'switch track, no text'],
  ['switch.css | .switch-track | height', 'switch track, no text'],
  ['switch.css | .switch-track::after | width', 'switch knob, decorative pseudo-element'],
  ['switch.css | .switch-track::after | height', 'switch knob, decorative pseudo-element'],
  ['theme.css | .legend-hypothesis::before, .legend-planck::before, .legend-wien::before, .legend-today::before, .legend-ghost::before | width', 'legend line sample, decorative pseudo-element'],
  ['theme.css | .legend-ghost::before | width', 'legend line sample, decorative pseudo-element'],
  ['theme.css | .legend-ghost::before | height', 'legend line sample, decorative pseudo-element'],
  ['theme.css | .legend-historical::before | width', 'legend triangle sample, decorative pseudo-element'],
  ['theme.css | .legend-historical::before | height', 'legend triangle sample, decorative pseudo-element'],
  ['theme.css | #explore-challenges li::before | width', 'check circle, decorative pseudo-element'],
  ['theme.css | #explore-challenges li::before | height', 'check circle, decorative pseudo-element'],
  ['timeline.css | .timeline-year::before | width', 'timeline dot, decorative pseudo-element'],
  ['timeline.css | .timeline-year::before | height', 'timeline dot, decorative pseudo-element'],
  ['timeline.css | .timeline-step | height', 'timeline step bar, no text'],
]);

function fixedSizes(css, file) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const keys = new Set();
  for (const [, rawSelector, body] of plain.matchAll(BLOCK)) {
    const selector = rawSelector.trim().replace(/\s+/g, ' ');
    for (const [, property] of body.matchAll(FIXED)) {
      keys.add(`${file} | ${selector} | ${property}`);
    }
  }
  return [...keys];
}

async function foundKeys() {
  const files = (await readdir(cssDir)).filter((name) => name.endsWith('.css'));
  const sheets = await Promise.all(files.map((name) => readFile(new URL(name, cssDir), 'utf8')));
  return new Set(files.flatMap((name, i) => fixedSizes(sheets[i], name)));
}

test('every fixed px width or height in css/ is a listed exception', async () => {
  const found = await foundKeys();
  const added = [...found].filter((key) => !EXCEPTIONS.has(key));
  assert.deepEqual(added, [], `new fixed px sizes, add them to EXCEPTIONS with a reason or use fluid units:\n${added.join('\n')}`);
});

test('every exception is still a fixed px size in css/', async () => {
  const found = await foundKeys();
  const stale = [...EXCEPTIONS.keys()].filter((key) => !found.has(key));
  assert.deepEqual(stale, [], `stale exceptions, remove them from EXCEPTIONS:\n${stale.join('\n')}`);
});

test('every exception has a non-empty reason', () => {
  for (const [key, reason] of EXCEPTIONS) {
    assert.equal(typeof reason, 'string', key);
    assert.ok(reason.trim().length > 0, key);
  }
});

test('fixedSizes reports width and height in px and nothing else', () => {
  assert.deepEqual(
    fixedSizes('.card p { width: 200px; height: 3rem; min-height: 40px; }', 'x.css'),
    ['x.css | .card p | width'],
  );
  assert.deepEqual(fixedSizes('a{color:red;height:12px}', 'y.css'), ['y.css | a | height']);
});
