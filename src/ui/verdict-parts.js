import { element } from './chapter-views.js';
import { moreButton } from './more.js';

export function holdsParts({ doc, t, chapter, depth }) {
  const stamp = element(doc, 'p', null, 'chapter-stamp holds');
  stamp.textContent = t('chapter.holds');
  const wonder = element(doc, 'p');
  wonder.textContent = t(`${chapter.id}.wonder`);
  const more = moreButton({ doc, t, paragraph: wonder, key: `${chapter.id}.wonder`, depth: depth() });
  return [stamp, wonder, more];
}

export function gapParts({ doc, t, chapter, chosen, gap }) {
  const stamp = element(doc, 'p', null, 'chapter-stamp');
  stamp.textContent = t('chapter.notHolds');
  const gapLine = element(doc, 'p', 'chapter-gap');
  gapLine.textContent = gap;
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  return [stamp, gapLine, hint];
}
