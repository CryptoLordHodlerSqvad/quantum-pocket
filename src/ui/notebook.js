import { unlockedBy, passedBy, pages, byPerson, pageId } from '../game/notebook.js';
import { element } from './chapter-views.js';
import { keepFocusIn } from './focus-trap.js';
import { setStyle } from './screen-style.js';
import { pageNode, formulaSlot } from './notebook-pages.js';
import { formulaCard } from './notebook-card.js';
import { createNotebookTabs } from './notebook-tabs.js';
import { isFinished } from '../state/progress.js';

const HIDDEN_STAGES = new Set(['hypotheses', 'predict', 'nature']);
const RESTORED = Symbol('restored');

export function createNotebookView({ doc, t, chapter, depth, notebook, onOpen, onDismiss }) {
  let finished = false;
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
  setStyle(panel, 'notes');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'notebook-title');
  panel.hidden = true;
  const title = element(doc, 'h2', 'notebook-title');
  title.tabIndex = -1;
  title.textContent = t('notebook.open');
  const count = element(doc, 'p', 'notebook-count');
  const head = element(doc, 'div', null, 'notebook-head');
  head.append(title, count);
  const tabs = createNotebookTabs(doc, t);
  const list = element(doc, 'div', null, 'notebook-list');
  const foot = element(doc, 'div', null, 'notebook-foot');
  const closeButton = element(doc, 'button', 'notebook-close');
  closeButton.type = 'button';
  closeButton.textContent = t('action.close');
  closeButton.addEventListener('click', onDismiss);
  foot.append(closeButton);
  panel.append(head, tabs.tablist, list, foot);
  doc.getElementById('app').append(panel);
  keepFocusIn(doc, panel, () => !panel.hidden);
  let groups = [];
  let latest = [];
  let moment = null;

  function personOf(id) {
    return chapter.anecdotes.find((anecdote) => pageId(chapter.id, anecdote) === id).person;
  }

  function refresh() {
    const seen = new Set(notebook.data().seen);
    const fresh = latest.filter((id) => !seen.has(id));
    dot.hidden = fresh.length === 0;
    if (fresh.length) {
      button.setAttribute(
        'aria-label',
        t('notebook.openNew', { params: { person: personOf(fresh.at(-1)) } }),
      );
    } else {
      button.removeAttribute('aria-label');
    }
  }

  function cardFor() {
    return finished && chapter.card ? formulaCard({ doc, t, chapter, depth: depth() }) : null;
  }

  function open() {
    const entries = pages(chapter, notebook);
    groups = byPerson(entries);
    const seen = new Set(notebook.data().seen);
    const fresh = entries.find((page) => page.found && !seen.has(page.id));
    count.textContent = t('notebook.count', {
      params: { found: entries.filter((page) => page.found).length, total: entries.length },
    });
    const nodes = new Map();
    const panels = tabs.render(groups, (group) =>
      group.pages.map((page) => {
        const node = pageNode(doc, t, page);
        nodes.set(page.id, node);
        return node;
      }),
    );
    list.replaceChildren(...panels, formulaSlot(doc, cardFor()));
    tabs.select(Math.max(groups.findIndex((group) => group.pages.includes(fresh)), 0));
    panel.hidden = false;
    notebook.markSeen();
    refresh();
    title.focus({ preventScroll: true });
    const freshNode = fresh && nodes.get(fresh.id);
    const isFirst = freshNode?.parentElement.firstElementChild === freshNode;
    list.scrollTop = freshNode && !isFirst ? freshNode.offsetTop - list.offsetTop : 0;
    onOpen();
  }

  function close() {
    const wasOpen = !panel.hidden;
    panel.hidden = true;
    if (wasOpen) button.focus();
  }

  function sync(stage, hypothesis) {
    if (stage === 'history') finished = true;
    button.style.visibility = HIDDEN_STAGES.has(stage) ? 'hidden' : '';
    const key = `${stage}/${hypothesis}`;
    const added = notebook.unlock(unlockedBy(chapter, stage, hypothesis));
    latest = key !== moment && moment !== RESTORED ? added : [...latest, ...added];
    moment = key;
    if (added.length) {
      live.textContent = t('notebook.newPage', { params: { person: personOf(added.at(-1)) } });
    }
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
    finished = isFinished(snapshot);
    latest = [...latest, ...notebook.unlock(passedBy(chapter, snapshot))];
    moment = RESTORED;
    refresh();
  }

  return {
    button,
    live,
    sync,
    restore,
    open,
    close,
    state: () => ({
      ...notebook.data(),
      open: !panel.hidden,
      hasNew: notebook.hasNew(),
      dot: !dot.hidden,
      persons: groups.map((group) => group.person),
      tab: groups[tabs.selected()]?.person ?? null,
      card: finished && chapter.card ? chapter.card.formula : null,
    }),
  };
}
