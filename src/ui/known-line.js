import { element, button } from './view-parts.js';

export function knownLines({ doc, t, missing, onOpen }) {
  return missing.map((entry) => {
    const line = element(doc, 'p', undefined, 'chapter-known');
    const link = button(doc, t(`${entry.chapter}.title`), () => onOpen(entry.chapter));
    link.className = 'chapter-known-link';
    link.dataset.chapter = entry.chapter;
    line.append(doc.createTextNode(`${t('intro.known', { params: { idea: t(entry.key) } })} `), link);
    return line;
  });
}
