import { electronHits } from '../chapters/ch11-electrons.js';
import { element } from './chapter-views.js';
import { svgElement } from './chart.js';

export const SCREEN_WIDTH = 320;
export const SCREEN_HEIGHT = 180;
const DOT_WIDTH = 0.8;

function dotPath(chapter, { x, y }) {
  const half = chapter.experiment.biprism.fringesShown / 2;
  const px = ((x + half) / (2 * half)) * SCREEN_WIDTH;
  const py = y * SCREEN_HEIGHT;
  return `M${px.toFixed(1)} ${py.toFixed(1)}h${DOT_WIDTH}`;
}

export function electronPath(chapter, hits) {
  return hits.map((hit) => dotPath(chapter, hit)).join('');
}

export function electronScreen(doc, chapter, hits) {
  const svg = svgElement(doc, 'svg', {
    viewBox: `0 0 ${SCREEN_WIDTH} ${SCREEN_HEIGHT}`,
    class: 'ch11-screen',
    'aria-hidden': 'true',
  });
  svg.append(
    svgElement(doc, 'rect', {
      class: 'ch11-screen-bg',
      x: 0,
      y: 0,
      width: SCREEN_WIDTH,
      height: SCREEN_HEIGHT,
    }),
    svgElement(doc, 'path', { class: 'ch11-dots', d: electronPath(chapter, hits) }),
  );
  return svg;
}

function frameButton({ doc, t, count, onPick }) {
  const node = element(doc, 'button', null, 'ch11-frame');
  node.type = 'button';
  node.setAttribute('data-count', String(count));
  node.textContent = t('ch11.electrons.count', { params: { count } });
  node.addEventListener('click', () => onPick(count));
  return { count, node };
}

export function electronPicker({ doc, t, chapter, seed, count, onPick }) {
  const box = element(doc, 'div', 'ch11-electrons');
  const prompt = element(doc, 'p', 'ch11-electrons-prompt');
  prompt.textContent = t('ch11.electrons.prompt');
  const group = element(doc, 'div', 'ch11-frames');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', 'ch11-electrons-prompt');
  const buttons = chapter.experiment.biprism.frames.map((n) =>
    frameButton({
      doc,
      t,
      count: n,
      onPick: (picked) => {
        if (picked !== current) onPick(picked);
      },
    }),
  );
  group.append(...buttons.map((entry) => entry.node));
  const screenBox = element(doc, 'div', 'ch11-screen-box');
  const caption = element(doc, 'p', 'ch11-electrons-caption', 'explore-note');
  caption.textContent = t('ch11.electrons.caption');
  const live = element(doc, 'p', 'ch11-electrons-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  box.append(prompt, group, screenBox, caption, live);

  let current = count;

  function update(next, announce = false) {
    current = next;
    for (const entry of buttons) {
      entry.node.setAttribute('aria-pressed', String(entry.count === next));
    }
    screenBox.replaceChildren(electronScreen(doc, chapter, electronHits(chapter, seed, next)));
    if (announce) {
      live.textContent = t('ch11.electrons.shown', { params: { count: next } });
    }
  }

  update(count);
  return { element: box, update };
}
