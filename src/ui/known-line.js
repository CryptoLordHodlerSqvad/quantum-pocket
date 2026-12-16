import { element, button } from './view-parts.js';

export function knownLines({ doc, t, missing, onOpen }) {
  return missing.map((entry) => {
    const line = element(doc, 'p', undefined, 'chapter-known');
    const title = t(`${entry.chapter}.title`);
    const link = button(doc, title, () => onOpen(entry.chapter));
    link.className = 'chapter-known-link';
    link.ariaLabel = t('intro.knownOpen', { params: { title } });
    link.dataset.chapter = entry.chapter;
    line.append(doc.createTextNode(`${t('intro.known', { params: { idea: t(entry.key) } })} `), link);
    return line;
  });
}
