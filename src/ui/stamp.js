import { element } from './view-parts.js';

export function stamp(doc, t, holds) {
  const node = element(doc, 'p', null, holds ? 'chapter-stamp holds' : 'chapter-stamp');
  node.textContent = t(holds ? 'chapter.holds' : 'chapter.notHolds');
  return node;
}
