import { element } from './chapter-views.js';
import { moreButton } from './more.js';
import { outcomeLine } from './outcome-line.js';

export function holdsParts({ doc, t, chapter, depth, outcome = null }) {
  const stamp = element(doc, 'p', null, 'chapter-stamp holds');
  stamp.textContent = t('chapter.holds');
  const line = outcomeLine({ doc, t, chapter, outcome });
  const wonder = element(doc, 'p');
  wonder.textContent = t(`${chapter.id}.wonder`);
  const more = moreButton({ doc, t, paragraph: wonder, key: `${chapter.id}.wonder`, depth: depth() });
  return [stamp, ...(line ? [line] : []), wonder, more];
}

export function gapParts({ doc, t, chapter, chosen, gap, outcome = null }) {
  const stamp = element(doc, 'p', null, 'chapter-stamp');
  stamp.textContent = t('chapter.notHolds');
  const line = outcomeLine({ doc, t, chapter, outcome });
  const gapLine = element(doc, 'p', 'chapter-gap');
  gapLine.textContent = gap;
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  return [stamp, ...(line ? [line] : []), gapLine, hint];
}
