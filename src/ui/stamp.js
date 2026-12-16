import { element } from './view-parts.js';

export function stampNode(doc, text, extra) {
  const node = element(doc, 'p', null, extra ? `chapter-stamp ${extra}` : 'chapter-stamp');
  node.textContent = text;
  return node;
}

export function stamp(doc, t, holds) {
  return stampNode(doc, t(holds ? 'chapter.holds' : 'chapter.notHolds'), holds ? 'holds' : '');
}

export function verdictLabel(doc, t, hypothesis) {
  const node = element(doc, 'p', null, 'chapter-verdict-of');
  node.textContent = t('chapter.verdictOf', {
    params: { person: hypothesis.person, year: String(hypothesis.year) },
  });
  return node;
}
