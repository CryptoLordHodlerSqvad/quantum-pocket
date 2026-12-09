import { REVISION } from 'three';
import { createShell } from './ui/shell.js';
import { trackButtonHeight } from './ui/button-reserve.js';
import { registerServiceWorker } from './sw/register.js';
import { applyLang, pickLanguage } from './i18n/lang.js';
import { loadDictionaries, loadOrbitalNames } from './i18n/load.js';
import { createTranslator } from './i18n/t.js';
import { createLabScreen } from './ui/lab-screen.js';
import { createRenderer } from './render/renderer.js';

const CAMERA_DISTANCE = 3;
const DEFAULT_SEED = 1;
const MAX_SEED = 4294967295;

const shell = createShell(document);
trackButtonHeight(document.getElementById('main-action'), document.documentElement, ResizeObserver);

const { scene, camera, requestRender, info } = createRenderer(shell.canvas);
camera.position.z = CAMERA_DISTANCE;

const seed = seedFrom(location.search);

function seedFrom(search) {
  const value = Number(new URLSearchParams(search).get('seed') ?? DEFAULT_SEED);
  return Number.isInteger(value) && value >= 0 && value <= MAX_SEED ? value : DEFAULT_SEED;
}

async function start() {
  const lang = pickLanguage(navigator.languages);
  applyLang(document, lang);
  const [dictionaries, names] = await Promise.all([loadDictionaries(), loadOrbitalNames()]);
  const t = createTranslator({ dictionaries, lang });
  const screens = {
    lab: createLabScreen({
      doc: document,
      t,
      names,
      scene,
      camera,
      requestRender,
      canvas: shell.canvas,
      seed,
    }),
  };
  let current = null;

  function showShell() {
    for (const screen of Object.values(screens)) screen.close();
    current = null;
    shell.setMainAction(t('action.lab'), () => openScreen('lab'));
  }

  function openScreen(name) {
    history.pushState({ screen: name }, '');
    current = name;
    screens[name].open();
    shell.hideMainAction();
  }

  window.addEventListener('popstate', () => {
    if (current) showShell();
  });

  const hook = Object.freeze({
    render_game_to_text() {
      const view = current ? screens[current].state() : shell.state();
      return JSON.stringify({
        screen: current ?? 'shell',
        three: REVISION,
        ...view,
        render: info(),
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
