import { element } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';
import { ladderSvg, orbitsSvg } from './ch04-ladder.js';
import { plateLines } from '../chapters/ch04.js';
import { jumpOf, ladderLevels } from '../chapters/ch04-levels.js';
import { visibleColour } from '../chapters/visible-colour.js';

function swatch(doc, nm, visible) {
  const uv = nm < visible[0];
  const node = element(doc, 'span', null, uv ? 'ch04-swatch uv' : 'ch04-swatch');
  node.setAttribute('aria-hidden', 'true');
  node.style.background = visibleColour(nm, visible);
  return node;
}

function lineEntry({ doc, t, lang, visible, line, onPick }) {
  const { n, nm } = line;
  const uv = nm < visible[0];
  const node = element(doc, 'button', null, 'ch04-line');
  node.type = 'button';
  node.setAttribute('data-line', String(n));
  node.setAttribute('aria-pressed', 'false');
  const label = element(doc, 'span');
  label.textContent = t(uv ? 'ch04.lineUltraviolet' : 'ch04.line', {
    params: { nm: formatTimes(lang, nm, 1) },
  });
  node.append(swatch(doc, nm, visible), label);
  node.addEventListener('click', () => onPick(n));
  return { n, node };
}

function ladderParts({ doc, t, lang, lower, upper }) {
  const jump = jumpOf(upper, lower);
  const title = element(doc, 'h3');
  title.textContent = t('ch04.ladderTitle');
  const jumpText = element(doc, 'p', 'ch04-jump');
  jumpText.textContent = t('ch04.jump', {
    params: {
      upper,
      lower,
      energy: formatTimes(lang, jump.energy, 2),
      nm: formatTimes(lang, jump.nm, 1),
    },
  });
  const levels = element(doc, 'p');
  const ground = ladderLevels(upper)[0].energy;
  levels.textContent = t('ch04.levels', { params: { ground: formatTimes(lang, ground, 2) } });
  return [title, ladderSvg(doc, t, { upper, lower, lang }), jumpText, levels];
}

function orbitParts({ doc, t, lower, upper }) {
  const note = element(doc, 'p');
  note.textContent = t('ch04.orbits');
  return [orbitsSvg(doc, t, { upper, lower }), note];
}

function drawingParts(next, args) {
  return next.drawing === 'orbits' ? orbitParts(args) : ladderParts(args);
}

export function linePicker({ doc, t, chapter, visible, picked, onPick }) {
  const lang = doc.documentElement.lang;
  const lower = chapter.experiment.series;
  const lines = plateLines(chapter);
  const box = element(doc, 'div', 'ch04-lines-box');
  const prompt = element(doc, 'p', 'ch04-lines-prompt');
  prompt.textContent = t('ch04.lines.prompt');
  const group = element(doc, 'div', 'ch04-lines');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', 'ch04-lines-prompt');
  const buttons = lines.map((line) => lineEntry({ doc, t, lang, visible, line, onPick }));
  group.append(...buttons.map((entry) => entry.node));
  const panel = element(doc, 'div', 'ch04-drawing');
  const live = element(doc, 'p', 'ch04-lines-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  box.append(prompt, group, panel, live);

  function update(next, announce = true) {
    for (const { n, node } of buttons) node.setAttribute('aria-pressed', String(next.line === n));
    if (next.line === null) return;
    const { nm } = lines.find((line) => line.n === next.line);
    panel.replaceChildren(...drawingParts(next, { doc, t, lang, lower, upper: next.line }));
    if (announce) {
      const key = next.drawing === 'orbits' ? 'ch04.showing.orbits' : 'ch04.showing.ladder';
      live.textContent = t(key, { params: { nm: formatTimes(lang, nm, 1) } });
    }
  }

  update(picked, false);
  return { element: box, update };
}
