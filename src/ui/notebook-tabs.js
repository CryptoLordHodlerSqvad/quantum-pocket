import { element } from './chapter-views.js';

const STEP_TO = Object.freeze({
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (index, count) => count - 1,
});

function tabFor(doc, index, person) {
  const tab = element(doc, 'button', `notebook-tab-${index}`, 'notebook-tab');
  tab.type = 'button';
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', `notebook-pages-${index}`);
  tab.textContent = person;
  return tab;
}

function panelFor(doc, index, nodes) {
  const panel = element(doc, 'section', `notebook-pages-${index}`, 'notebook-pages');
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', `notebook-tab-${index}`);
  panel.tabIndex = 0;
  panel.append(...nodes);
  return panel;
}

export function createNotebookTabs(doc, t) {
  const tablist = element(doc, 'div', null, 'notebook-tabs');
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', t('notebook.people'));
  let tabs = [];
  let panels = [];
  let current = 0;

  function select(index, focus = false) {
    current = index;
    tabs.forEach((tab, j) => {
      const on = j === index;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      panels[j].hidden = !on;
    });
    if (!focus) return;
    tabs[index].focus();
    tabs[index].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function render(groups, nodesOf) {
    tabs = groups.map((group, i) => tabFor(doc, i, group.person));
    panels = groups.map((group, i) => panelFor(doc, i, nodesOf(group)));
    tablist.replaceChildren(...tabs);
    return panels;
  }

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) select(tabs.indexOf(tab));
  });
  tablist.addEventListener('keydown', (event) => {
    if (!Object.hasOwn(STEP_TO, event.key)) return;
    event.preventDefault();
    select(STEP_TO[event.key](current, tabs.length), true);
  });

  return { tablist, render, select, selected: () => current };
}
