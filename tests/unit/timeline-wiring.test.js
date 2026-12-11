import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [main, css, html] = await Promise.all([
  readFile(new URL('../../src/main.js', import.meta.url), 'utf8'),
  readFile(new URL('../../css/timeline.css', import.meta.url), 'utf8'),
  readFile(new URL('../../index.html', import.meta.url), 'utf8'),
]);

test('main.js wires the timeline into the shell', () => {
  assert.match(main, /import \{ createTimeline \} from '\.\/ui\/timeline\.js';/);
  assert.match(main, /timeline\.update\(savedChapter\(\)\)/);
  assert.ok(!main.includes('chapterLabel'));
  assert.ok(!main.includes("'chapter.resume'"));
  assert.ok(main.split('\n').length <= 200);
});

test('timeline.css hides the canvas outside the lab and styles the card', () => {
  assert.ok(css.includes('html:not(.lab-open) #app > #scene'));
  assert.match(css, /html:not\(\.lab-open\) #app > #scene \{ visibility: hidden; \}/);
  assert.ok(css.includes('#timeline .timeline-card'));
});

test('index.html links timeline.css right after settings.css', () => {
  assert.ok(html.includes('<link rel="stylesheet" href="./css/settings.css">\n<link rel="stylesheet" href="./css/timeline.css">\n'));
});
