import { element } from './chapter-views.js';
import { sourcedEntry, note } from './sourced-entry.js';

function foundPage(doc, t, anecdote) {
  const article = sourcedEntry(doc, t, 'notebook-page', anecdote);
  if (anecdote.grade === 'told') article.append(note(doc, t('chapter.told')));
  if (anecdote.translation) article.append(note(doc, t('chapter.translated')));
  return article;
}

function silhouettePage(doc, t, step) {
  const article = element(doc, 'article', null, 'notebook-page notebook-silhouette');
  const body = element(doc, 'p');
  body.textContent = t('notebook.hidden', { params: { n: step } });
  article.append(body);
  return article;
}

export function pageNode(doc, t, page) {
  return page.found ? foundPage(doc, t, page.anecdote) : silhouettePage(doc, t, page.step);
}

export function formulaSlot(doc, card = null) {
  if (card) {
    const slot = element(doc, 'div', null, 'notebook-formula filled');
    slot.append(card);
    return slot;
  }
  const slot = element(doc, 'div', null, 'notebook-formula');
  slot.setAttribute('aria-hidden', 'true');
  return slot;
}
