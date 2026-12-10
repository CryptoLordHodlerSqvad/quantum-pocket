import { REVISION } from 'three';
import { createShell } from './ui/shell.js';
import { trackButtonHeight } from './ui/button-reserve.js';
import { registerServiceWorker } from './sw/register.js';
import { applyLang, pickLanguage } from './i18n/lang.js';
import { loadDictionaries, loadJson, loadOrbitalNames } from './i18n/load.js';
import { createTranslator } from './i18n/t.js';
import { loadSettings, saveSettings } from './state/settings.js';
import { createLabScreen } from './ui/lab-screen.js';
import { createQubitScreen } from './ui/qubit-screen.js';
import { createChapterScreen } from './ui/chapter-screen.js';
import { loadChapter } from './chapters/loader.js';
import { createRenderer } from './render/renderer.js';

const CAMERA_DISTANCE = 3;
const DEFAULT_SEED = 1;
const MAX_SEED = 4294967295;

const shell = createShell(document);
trackButtonHeight(document.getElementById('main-action'), document.documentElement, ResizeObserver);

const { scene, camera, requestRender, info } = createRenderer(shell.canvas);
camera.position.z = CAMERA_DISTANCE;

const seed = seedFrom(location.search);
const storage = safeStorage();
const settings = loadSettings(storage);

function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function seedFrom(search) {
  const value = Number(new URLSearchParams(search).get('seed') ?? DEFAULT_SEED);
  return Number.isInteger(value) && value >= 0 && value <= MAX_SEED ? value : DEFAULT_SEED;
}

async function start() {
  const lang = pickLanguage(navigator.languages);
  applyLang(document, lang);
  const [ui, names, ch01, light, { rows: colours }] = await Promise.all([
    loadDictionaries(),
    loadOrbitalNames(),
    loadChapter('ch01'),
    loadJson(new URL('../data/physics/light.json', import.meta.url)),
    loadJson(new URL('../data/physics/blackbody-colors.json', import.meta.url)),
  ]);
  const visible = [light.visible_min_wavelength.value, light.visible_max_wavelength.value];
  const dictionaries = {
    it: { ...ui.it, ...ch01.dictionaries.it },
    en: { ...ui.en, ...ch01.dictionaries.en },
  };
  const base = createTranslator({ dictionaries, lang });
  const withDepth = (options = {}) => ({ depth: settings.depth ?? 'explorer', ...options });
  const t = (key, options) => base(key, withDepth(options));
  t.lookup = (key, options) => base.lookup(key, withDepth(options));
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
    qubit: createQubitScreen({ doc: document, t, seed }),
    chapter: createChapterScreen({
      doc: document,
      t,
      chapter: ch01.chapter,
      seed,
      depth: () => settings.depth,
      chooseDepth,
      visible,
      colours,
    }),
  };
  const menu = createShellMenu();
  let current = null;

  function chooseDepth(depth) {
    settings.depth = depth;
    saveSettings(storage, settings);
    screens[current]?.refresh?.();
  }

  function showShell() {
    for (const screen of Object.values(screens)) screen.close();
    current = null;
    menu.hidden = false;
    shell.setMainAction(t('action.lab'), () => openScreen('lab'));
  }

  function openScreen(name) {
    history.pushState({ screen: name }, '');
    current = name;
    screens[name].open();
    menu.hidden = true;
    shell.hideMainAction();
  }

  function createShellMenu() {
    const nav = document.createElement('nav');
    nav.id = 'shell-menu';
    nav.append(
      menuButton('chapter-entry', t('ch01.title'), 'chapter'),
      menuButton('qubit-entry', t('action.qubit'), 'qubit'),
    );
    document.getElementById('app').append(nav);
    return nav;
  }

  function menuButton(id, label, screen) {
    const entry = document.createElement('button');
    entry.id = id;
    entry.type = 'button';
    entry.textContent = label;
    entry.addEventListener('click', () => openScreen(screen));
    return entry;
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
    advanceTime(ms) {
      screens[current]?.advance?.(ms);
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
