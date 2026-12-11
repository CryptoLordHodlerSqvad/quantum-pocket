import { unlockedBy, passedBy, pages } from '../game/notebook.js';
import { element } from './chapter-views.js';

const HIDDEN_STAGES = new Set(['hypotheses', 'predict', 'nature']);

function note(doc, label) {
  const node = element(doc, 'p', null, 'chapter-note');
  node.textContent = label;
  return node;
}

function foundPage(doc, t, anecdote) {
  const article = element(doc, 'article', null, 'notebook-page');
  const body = element(doc, 'p');
  body.textContent = t(anecdote.key, { params: anecdote.params ?? {} });
  const source = element(doc, 'p', null, 'chapter-source');
  source.textContent = t('chapter.source', { params: { source: anecdote.source } });
  article.append(body, source);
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

function pageNode(doc, t, page) {
  return page.found ? foundPage(doc, t, page.anecdote) : silhouettePage(doc, t, page.step);
}

export function createNotebookView({ doc, t, chapter, notebook, onOpen, onDismiss }) {
  const button = element(doc, 'button', 'notebook-open', 'notebook-open');
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', 'notebook-panel');
  const icon = element(doc, 'span', null, 'notebook-icon');
  icon.setAttribute('aria-hidden', 'true');
  const label = element(doc, 'span');
  label.textContent = t('notebook.open');
  const dot = element(doc, 'span', null, 'notebook-dot');
  dot.setAttribute('aria-hidden', 'true');
  button.append(icon, label, dot);

  const live = element(doc, 'p', 'notebook-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');

  const panel = element(doc, 'div', 'notebook-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'notebook-title');
  panel.hidden = true;
  const title = element(doc, 'h2', 'notebook-title');
  title.tabIndex = -1;
  const count = element(doc, 'p', 'notebook-count');
  const head = element(doc, 'div', null, 'notebook-head');
  head.append(title, count);
  const list = element(doc, 'div', null, 'notebook-list');
  list.tabIndex = 0;
  list.setAttribute('aria-labelledby', 'notebook-title');
  const foot = element(doc, 'div', null, 'notebook-foot');
  const closeButton = element(doc, 'button', 'notebook-close');
  closeButton.type = 'button';
  closeButton.textContent = t('action.close');
  closeButton.addEventListener('click', onDismiss);
  doc.getElementById('app').append(panel);

  function refresh() {
    const hasNew = notebook.hasNew();
    dot.hidden = !hasNew;
    if (hasNew) button.setAttribute('aria-label', t('notebook.openNew'));
    else button.removeAttribute('aria-label');
  }

  function open() {
    const entries = pages(chapter, notebook);
    const seen = new Set(notebook.data().seen);
    const fresh = entries.findIndex((page) => page.found && !seen.has(page.id));
    title.textContent = t('notebook.open');
    count.textContent = t('notebook.count', {
      params: { found: entries.filter((page) => page.found).length, total: entries.length },
    });
    const items = entries.map((page) => pageNode(doc, t, page));
    list.replaceChildren(...items);
    foot.replaceChildren(closeButton);
    panel.replaceChildren(head, list, foot);
    panel.hidden = false;
    notebook.markSeen();
    refresh();
    title.focus({ preventScroll: true });
    list.scrollTop = fresh < 0 ? 0 : items[fresh].offsetTop - list.offsetTop;
    onOpen();
  }

  function close() {
    const wasOpen = !panel.hidden;
    panel.hidden = true;
    if (wasOpen) button.focus();
  }

  function sync(stage, hypothesis) {
    button.style.visibility = HIDDEN_STAGES.has(stage) ? 'hidden' : '';
    const added = notebook.unlock(unlockedBy(chapter, stage, hypothesis));
    if (added.length) live.textContent = t('notebook.newPage');
    refresh();
  }

  button.addEventListener('click', open);
  panel.addEventListener('click', (event) => {
    if (event.target === panel) onDismiss();
  });
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) onDismiss();
  });
  refresh();

  function restore(snapshot) {
    notebook.unlock(passedBy(chapter, snapshot));
    refresh();
  }

  return {
    button,
    live,
    sync,
    restore,
    open,
    close,
    state: () => ({ ...notebook.data(), open: !panel.hidden, hasNew: notebook.hasNew() }),
  };
}
