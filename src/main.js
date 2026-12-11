import { REVISION } from 'three';
import { createShell } from './ui/shell.js';
import { createShellMenu } from './ui/shell-menu.js';
import { createNavigator } from './ui/navigation.js';
import { useManualTime } from './ui/chapter-clock.js';
import { trackButtonHeight } from './ui/button-reserve.js';
import { installGameHook } from './ui/game-hook.js';
import { registerServiceWorker } from './sw/register.js';
import { applyLang, pickLanguage } from './i18n/lang.js';
import { loadDictionaries, loadJson, loadOrbitalNames } from './i18n/load.js';
import { createTranslator } from './i18n/t.js';
import { createMotion } from './ui/motion.js';
import { startSound } from './audio/sound.js';
import { loadSettings, saveSettings } from './state/settings.js';
import { languagePair } from './ui/settings-controls.js';
import { loadProgress, resumeStage, saveProgress, stepOf } from './state/progress.js';
import { requestPersistence, safeStorage } from './state/storage.js';
import { createLabScreen } from './ui/lab-screen.js';
import { createQubitScreen } from './ui/qubit-screen.js';
import { createChapterScreen } from './ui/chapter-screen.js';
import { loadChapter } from './chapters/loader.js';
import { tryCreateRenderer } from './render/renderer.js';

const CAMERA_DISTANCE = 3;
const DEFAULT_SEED = 1;
const MAX_SEED = 4294967295;
const CHAPTER = 'ch01';

const shell = createShell(document);
trackButtonHeight(document.getElementById('main-action'), document.documentElement, ResizeObserver);
if (navigator.webdriver) useManualTime();

const gl = tryCreateRenderer(shell.canvas);
if (gl) gl.camera.position.z = CAMERA_DISTANCE;

const seed = seedFrom(location.search);
const storage = safeStorage();
const settings = loadSettings(storage);
const motion = createMotion({ doc: document, win: window, forced: settings.motion });
const sound = startSound(window, document, settings.sound);
let progress = loadProgress(storage);

function seedFrom(search) {
  const value = Number(new URLSearchParams(search).get('seed') ?? DEFAULT_SEED);
  return Number.isInteger(value) && value >= 0 && value <= MAX_SEED ? value : DEFAULT_SEED;
}

async function start() {
  const lang = settings.lang ?? pickLanguage(navigator.languages);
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
  const prefs = {
    soundOn: () => settings.sound,
    chooseSound,
    motionReduced: () => motion.reduced(),
    motionSystem: () => motion.system(),
    watchMotion: (fn) => motion.watch(fn),
    chooseMotion,
    lang: () => lang,
    chooseLang,
  };
  const screens = {
    qubit: createQubitScreen({ doc: document, t, seed }),
    chapter: createChapterScreen({
      doc: document,
      t,
      chapter: ch01.chapter,
      notebook: progress.notebook,
      seed,
      depth: () => settings.depth,
      chooseDepth,
      sound,
      settings: prefs,
      push: (state) => route.push(state),
      visible,
      colours,
      onChange: save,
      stage3d: gl && { canvas: shell.canvas, scene: gl.scene, camera: gl.camera, requestRender: gl.requestRender, reducedMotion: () => motion.reduced() },
    }),
  };
  if (gl) {
    screens.lab = createLabScreen({
      doc: document,
      t,
      names,
      scene: gl.scene,
      camera: gl.camera,
      requestRender: gl.requestRender,
      canvas: shell.canvas,
      seed,
    });
  }
  const savedChapter = () => (progress.chapter === CHAPTER ? progress.snapshot : null);
  const menu = createShellMenu(document, [
    { id: 'chapter-entry', label: t('ch01.title'), onClick: () => openScreen('chapter', savedChapter()) },
    { id: 'qubit-entry', label: t('action.qubit'), onClick: () => openScreen('qubit') },
  ]);
  let current = null, leavingForLang = false;
  menu.prepend(Object.assign(languagePair({ doc: document, t, current: () => lang, onChoose: chooseLang }), { id: 'shell-lang' }));
  function save() {
    if (current !== 'chapter') return;
    const snapshot = screens.chapter.snapshot();
    const notebook = screens.chapter.notebook();
    progress = { chapter: CHAPTER, snapshot, notebook };
    saveProgress(storage, CHAPTER, snapshot, notebook);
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

  function chooseMotion(next) {
    settings.motion = next;
    saveSettings(storage, settings);
    motion.set(next);
  }

  function chooseLang(next) {
    if (next === lang) return;
    settings.lang = next;
    saveSettings(storage, settings);
    if (current !== 'chapter') return location.reload();
    save();
    leavingForLang = true; screens.chapter.exit();
  }

  function showShell() {
    for (const screen of Object.values(screens)) screen.close();
    current = null;
    menu.hidden = false;
    menu.querySelector('#chapter-entry').textContent = chapterLabel();
    if (screens.lab) shell.setMainAction(t('action.lab'), () => openScreen('lab'));
    else shell.hideMainAction();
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

  function onState(state) {
    if (!screens[state.screen] && leavingForLang) { route.replace({ screen: 'shell', resume: 'chapter' }); return location.reload(); }
    if (!screens[state.screen]) return showShell();
    if (state.screen === current) return screens[current].navigate?.(state);
    openScreen(state.screen, state.screen === 'chapter' ? savedChapter() : null, false);
    if (state.screen === 'chapter') screens.chapter.navigate(state);
  }
  const route = createNavigator({ win: window, onState });
  const resume = history.state?.resume === 'chapter' && savedChapter() !== null;
  route.start({ screen: 'shell' });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  window.addEventListener('pagehide', save);
  requestPersistence(navigator);

  installGameHook({ win: window, revision: REVISION, shell, screens, current: () => current, gl, useManualTime });

  showShell();
  if (resume) openScreen('chapter', savedChapter());
}

start().catch((error) => console.error(error));

registerServiceWorker(navigator, document);
