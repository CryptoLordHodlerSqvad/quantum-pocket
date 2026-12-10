import { REVISION } from 'three';
import { createShell } from './ui/shell.js';
import { createNavigator } from './ui/navigation.js';
import { useManualTime } from './ui/chapter-clock.js';
import { trackButtonHeight } from './ui/button-reserve.js';
import { registerServiceWorker } from './sw/register.js';
import { applyLang, pickLanguage } from './i18n/lang.js';
import { loadDictionaries, loadJson, loadOrbitalNames } from './i18n/load.js';
import { createTranslator } from './i18n/t.js';
import { startSound } from './audio/sound.js';
import { loadSettings, saveSettings } from './state/settings.js';
import { loadProgress, resumeStage, saveProgress, stepOf } from './state/progress.js';
import { requestPersistence, safeStorage } from './state/storage.js';
import { createLabScreen } from './ui/lab-screen.js';
import { createQubitScreen } from './ui/qubit-screen.js';
import { createChapterScreen } from './ui/chapter-screen.js';
import { loadChapter } from './chapters/loader.js';
import { createRenderer } from './render/renderer.js';

const CAMERA_DISTANCE = 3;
const DEFAULT_SEED = 1;
const MAX_SEED = 4294967295;
const CHAPTER = 'ch01';

const shell = createShell(document);
trackButtonHeight(document.getElementById('main-action'), document.documentElement, ResizeObserver);
if (navigator.webdriver) useManualTime();

const { scene, camera, requestRender, info } = createRenderer(shell.canvas);
camera.position.z = CAMERA_DISTANCE;

const seed = seedFrom(location.search);
const storage = safeStorage();
const settings = loadSettings(storage);
const sound = startSound(window, document, settings.sound);
let progress = loadProgress(storage);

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
      sound,
      soundOn: () => settings.sound,
      chooseSound,
      push: (state) => route.push(state),
      visible,
      colours,
      onChange: save,
    }),
  };
  const savedChapter = () => (progress.chapter === CHAPTER ? progress.snapshot : null);
  const menu = createShellMenu();
  let current = null;

  function save() {
    if (current !== 'chapter') return;
    const snapshot = screens.chapter.snapshot();
    progress = { chapter: CHAPTER, snapshot };
    saveProgress(storage, CHAPTER, snapshot);
  }

  function chooseDepth(depth) {
    settings.depth = depth;
    saveSettings(storage, settings);
    screens[current]?.refresh?.();
  }

  function chooseSound(on) {
    settings.sound = on;
    saveSettings(storage, settings);
    sound.setEnabled(on);
  }

  function showShell() {
    for (const screen of Object.values(screens)) screen.close();
    current = null;
    menu.hidden = false;
    menu.querySelector('#chapter-entry').textContent = chapterLabel();
    shell.setMainAction(t('action.lab'), () => openScreen('lab'));
  }

  function openScreen(name, snapshot = null, push = true) {
    if (push) route.push(snapshot ? { screen: name, stage: resumeStage(snapshot.stage) } : { screen: name });
    current = name;
    screens[name].open(snapshot);
    menu.hidden = true;
    shell.hideMainAction();
  }

  function chapterLabel() {
    const snapshot = savedChapter();
    if (!snapshot) return t('ch01.title');
    return t('chapter.resume', { params: { title: t('ch01.title'), n: stepOf(snapshot.stage) } });
  }

  function createShellMenu() {
    const nav = document.createElement('nav');
    nav.id = 'shell-menu';
    nav.append(
      menuButton('chapter-entry', t('ch01.title'), () => openScreen('chapter', savedChapter())),
      menuButton('qubit-entry', t('action.qubit'), () => openScreen('qubit')),
    );
    document.getElementById('app').append(nav);
    return nav;
  }

  function menuButton(id, label, onClick) {
    const entry = document.createElement('button');
    entry.id = id;
    entry.type = 'button';
    entry.textContent = label;
    entry.addEventListener('click', onClick);
    return entry;
  }

  function onState(state) {
    if (!screens[state.screen]) return showShell();
    if (state.screen === current) return screens[current].navigate?.(state);
    openScreen(state.screen, state.screen === 'chapter' ? savedChapter() : null, false);
    if (state.screen === 'chapter') screens.chapter.navigate(state);
  }
  const route = createNavigator({ win: window, onState });
  route.start({ screen: 'shell' });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  window.addEventListener('pagehide', save);
  requestPersistence(navigator);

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
      useManualTime();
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
