import { element } from './chapter-views.js';
import { moreButton } from './more.js';
import { outcomeLine } from './outcome-line.js';
import { stamp as stampOf } from './stamp.js';

export function holdsParts({ doc, t, chapter, depth, outcome = null }) {
  const stamp = stampOf(doc, t, true);
  const line = outcomeLine({ doc, t, chapter, outcome });
  const wonder = element(doc, 'p');
  wonder.textContent = t(`${chapter.id}.wonder`);
  const more = moreButton({ doc, t, paragraph: wonder, key: `${chapter.id}.wonder`, depth: depth() });
  return [stamp, ...(line ? [line] : []), wonder, more];
}

export function gapParts({ doc, t, chapter, chosen, gap, outcome = null }) {
  const stamp = stampOf(doc, t, false);
  const line = outcomeLine({ doc, t, chapter, outcome });
  const gapLine = element(doc, 'p', 'chapter-gap');
  gapLine.textContent = gap;
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  return [stamp, ...(line ? [line] : []), gapLine, hint];
}
