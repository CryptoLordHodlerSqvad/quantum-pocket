import { element } from '../chapter-views.js';
import { createThumbDraw } from './curve-draw.js';

const STAMP_DELAY_MS = 500;

export function createDetails({ doc, sound, win, setTimer = setTimeout }) {
  const thumbs = createThumbDraw({ win });
  let stamped = false;

  function year(chapter) {
    const node = element(doc, 'p', 'chapter-year', 'chapter-year');
    node.textContent = String(chapter.year);
    if (!stamped) {
      stamped = true;
      node.classList.add('stamping');
      setTimer(() => sound.stamp(), STAMP_DELAY_MS);
    }
    return node;
  }

  function reset() {
    stamped = false;
  }

  return Object.freeze({
    year,
    thumb: (svg, key) => thumbs.observe(svg, key),
    reset,
  });
}
