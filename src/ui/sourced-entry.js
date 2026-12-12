import { element, text } from './chapter-views.js';

export function sourcedEntry(doc, t, className, item) {
  const node = element(doc, 'article', null, className);
  const body = element(doc, 'p');
  body.textContent = text(t, item);
  const source = element(doc, 'p', null, 'chapter-source');
  source.textContent = t('chapter.source', { params: { source: item.source } });
  node.append(body, source);
  return node;
}

export function note(doc, label) {
  const node = element(doc, 'p', null, 'chapter-note');
  node.textContent = label;
  return node;
}
