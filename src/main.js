import { REVISION } from 'three';
import { createShell } from './ui/shell.js';
import { trackButtonHeight } from './ui/button-reserve.js';
import { registerServiceWorker } from './sw/register.js';
import { applyLang, pickLanguage } from './i18n/lang.js';
import { loadDictionaries, loadOrbitalNames } from './i18n/load.js';
import { createTranslator } from './i18n/t.js';
import { createLab } from './ui/lab.js';
import { orbitalName } from './ui/orbital-state.js';
import { ORBITAL_KIND } from './engine/hydrogen.js';

const shell = createShell(document);
trackButtonHeight(document.getElementById('main-action'), document.documentElement, ResizeObserver);

async function start() {
  const lang = pickLanguage(navigator.languages);
  applyLang(document, lang);
  const [dictionaries, names] = await Promise.all([loadDictionaries(), loadOrbitalNames()]);
  const t = createTranslator({ dictionaries, lang });
  const lab = createLab({ doc: document, t, names, onChange: () => {} });
  let labOpen = false;

  function showShell() {
    labOpen = false;
    lab.close();
    shell.setMainAction(t('action.lab'), openLab);
  }

  function openLab() {
    history.pushState({ screen: 'lab' }, '');
    labOpen = true;
    lab.open();
    shell.hideMainAction();
  }

  window.addEventListener('popstate', () => {
    if (labOpen) showShell();
  });

  const hook = Object.freeze({
    render_game_to_text() {
      if (!labOpen) return JSON.stringify({ screen: 'shell', three: REVISION, ...shell.state() });
      const state = lab.state();
      return JSON.stringify({
        screen: 'lab',
        three: REVISION,
        ...state,
        name: orbitalName(state, names),
        kind: ORBITAL_KIND,
      });
    },
    advanceTime() {
      return hook.render_game_to_text();
    },
  });

  Object.defineProperty(window, '__game', {
    value: hook,
    writable: false,
    configurable: false,
    enumerable: false,
  });

  showShell();
}

start().catch((error) => console.error(error));

registerServiceWorker(navigator, document);
