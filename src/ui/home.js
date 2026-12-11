import { createShellMenu } from './shell-menu.js';
import { createTimeline } from './timeline.js';
import { languagePair } from './settings-controls.js';

export function createHome({ doc, t, chapter, lang, chooseLang, shell, hasLab, openChapter, openQubit, openLab }) {
  const menu = createShellMenu(doc, [
    { id: 'qubit-entry', label: t('action.qubit'), onClick: openQubit },
  ]);
  const timeline = createTimeline({ doc, t, chapter, onOpen: openChapter });
  menu.prepend(timeline.element);
  menu.prepend(Object.assign(languagePair({ doc, t, current: () => lang, onChoose: chooseLang }), { id: 'shell-lang' }));

  function show(snapshot) {
    menu.hidden = false;
    timeline.update(snapshot);
    if (hasLab) shell.setMainAction(t('action.lab'), openLab);
    else shell.hideMainAction();
  }

  function hide() {
    menu.hidden = true;
  }

  return Object.freeze({ show, hide });
}
