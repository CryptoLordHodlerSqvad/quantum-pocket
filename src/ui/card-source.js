import { element } from './view-parts.js';

export function sourceFolded(depth) {
  return depth === 'explorer';
}

export function sourceNode(doc, t, source, folded) {
  const line = element(doc, 'p', null, 'chapter-source');
  line.textContent = t('chapter.source', { params: { source } });
  if (!folded) return line;
  const details = element(doc, 'details', null, 'chapter-card-source');
  const summary = element(doc, 'summary');
  summary.textContent = t('action.source');
  details.append(summary, line);
  return details;
}
