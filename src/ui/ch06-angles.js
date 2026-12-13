import { element } from './chapter-views.js';
import { formatTimes } from './predict-axis.js';
import { shiftAt, shiftedLine } from '../chapters/ch06.js';

function angleButton({ doc, t, angle, onPick }) {
  const node = element(doc, 'button', null, 'ch06-angle');
  node.type = 'button';
  node.setAttribute('data-angle', String(angle));
  node.setAttribute('aria-pressed', 'false');
  node.textContent = t('ch06.angleButton', { params: { angle } });
  node.addEventListener('click', () => onPick(angle));
  return { angle, node };
}

export function anglePicker({ doc, t, chapter, angle, onPick }) {
  const lang = doc.documentElement.lang;
  const box = element(doc, 'div', 'ch06-angles-box');
  const prompt = element(doc, 'p', 'ch06-angles-prompt');
  prompt.textContent = t('ch06.angles.prompt');
  const group = element(doc, 'div', 'ch06-angles');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', 'ch06-angles-prompt');
  const buttons = chapter.experiment.angles.map((value) =>
    angleButton({ doc, t, angle: value, onPick }),
  );
  group.append(...buttons.map((entry) => entry.node));
  const shift = element(doc, 'p', 'ch06-shift');
  const live = element(doc, 'p', 'ch06-angles-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  box.append(prompt, group, shift, live);

  function update(next, peak = null) {
    for (const entry of buttons) {
      entry.node.setAttribute('aria-pressed', String(entry.angle === next));
    }
    shift.textContent = t('ch06.shiftValue', {
      params: {
        angle: next,
        shift: formatTimes(lang, shiftAt(next), 2),
        line: formatTimes(lang, shiftedLine(chapter, next), 2),
      },
    });
    if (typeof peak === 'number') {
      live.textContent = t('ch06.showing', {
        params: { angle: next, peak: formatTimes(lang, peak, 1) },
      });
    }
  }

  update(angle);
  return { element: box, update };
}
