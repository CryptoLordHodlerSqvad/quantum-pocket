import { element } from './view-parts.js';

export function stampNode(doc, text, extra) {
  const node = element(doc, 'p', null, extra ? `chapter-stamp ${extra}` : 'chapter-stamp');
  node.textContent = text;
  return node;
}

export function stamp(doc, t, holds) {
  return stampNode(doc, t(holds ? 'chapter.holds' : 'chapter.notHolds'), holds ? 'holds' : '');
}
