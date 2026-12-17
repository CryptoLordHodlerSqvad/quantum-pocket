import { REVISION } from 'three';
import { createShell } from './ui/shell.js';
import { createHome } from './ui/home.js';
import { createOnboarding } from './ui/onboarding.js';
import { createNavigator } from './ui/navigation.js';
import { useManualTime } from './ui/chapter-clock.js';
import { trackButtonHeight } from './ui/button-reserve.js';
import { installGameHook } from './ui/game-hook.js';
import { registerServiceWorker } from './sw/register.js';
import { applyLang, pickLanguage } from './i18n/lang.js';
import { loadDictionaries, loadJson, loadOrbitalNames } from './i18n/load.js';
import { createTranslator } from './i18n/t.js';
import { termIndex } from './i18n/terms.js';
import { observeTerms } from './ui/terms.js';
import { createPrefs } from './ui/prefs.js';
import { createMotion } from './ui/motion.js';
import { startSound } from './audio/sound.js';
import { loadSettings, saveSettings } from './state/settings.js';
import { loadProgress, notebookOf, resumeStage, saveProgress, snapshotOf, withChapter } from './state/progress.js';
import { requestPersistence, safeStorage } from './state/storage.js';
import { seedFrom } from './state/seed.js';
import { createLabScreen } from './ui/lab-screen.js';
import { createQubitScreen } from './ui/qubit-screen.js';
import { createChapterScreen } from './ui/chapter-screen.js';
import { createEndScreen } from './ui/end-screen.js';
import { journeyForward } from './state/journey.js';
import { forwardOf, loadRegistry, mergeDictionaries } from './chapters/registry.js';
import { knownNotebook } from './game/notebook.js';
import { missingPrerequisites } from './state/prerequisites.js';
import { knownLines } from './ui/known-line.js';
import { watchThemeColor } from './ui/theme-color.js';
import { tryCreateRenderer } from './render/renderer.js';

const shell = createShell(document);
trackButtonHeight(document.getElementById('main-action'), document.documentElement, ResizeObserver);
if (navigator.webdriver) useManualTime();

const gl = tryCreateRenderer(shell.canvas);

const seed = seedFrom(location.search);
const storage = safeStorage();
const settings = loadSettings(storage);
const motion = createMotion({ doc: document, win: window, forced: settings.motion });
const sound = startSound(window, document, settings.sound);
let progress = loadProgress(storage);

async function start() {
  const lang = settings.lang ?? pickLanguage(navigator.languages);
  applyLang(document, lang);
  const [ui, names, registry, light, { rows: colours }, guide] = await Promise.all([
    loadDictionaries(),
    loadOrbitalNames(),
    loadRegistry(),
    loadJson(new URL('../data/physics/light.json', import.meta.url)),
    loadJson(new URL('../data/physics/blackbody-colors.json', import.meta.url)),
    loadJson(new URL('../data/guide.json', import.meta.url)),
  ]);
  const playable = registry.filter((entry) => !entry.coming);
  const active = playable.find((entry) => entry.id === (history.state?.chapter ?? progress.chapter)) ?? playable[0];
  const CHAPTER = active.id;
  const visible = [light.visible_min_wavelength.value, light.visible_max_wavelength.value];
  const dictionaries = mergeDictionaries(ui, registry);
  const base = createTranslator({ dictionaries, lang });
  const withDepth = (options = {}) => ({ depth: settings.depth ?? 'explorer', ...options });
  const t = (key, options) => base(key, withDepth(options));
  t.lookup = (key, options) => base.lookup(key, withDepth(options));
  observeTerms({ doc: document, t, index: termIndex(dictionaries[lang], lang), lang });
  const prefs = createPrefs({ settings, storage, motion, sound, lang, chooseLang, transfer: { chapter: active.chapter, current: () => { save(); return progress; }, replace: replaceProgress } });
  const screens = {
    qubit: createQubitScreen({ doc: document, t, seed }),
    end: createEndScreen({ doc: document, t, chapters: playable.map((entry) => entry.chapter), progress: () => progress, onBack: () => history.back() }),
    chapter: createChapterScreen({
      doc: document,
      t,
      chapter: active.chapter,
      notebook: notebookOf(progress, CHAPTER) && knownNotebook(notebookOf(progress, CHAPTER), playable.map((entry) => entry.chapter)),
      seed,
      depth: () => settings.depth,
      chooseDepth,
      sound,
      settings: prefs,
      push: (state) => route.push(state),
      replace: (state) => route.replace(state),
      visible,
      colours,
      names,
      forward: forwardOf(registry, CHAPTER),
      onForward: (id) => reopenChapter(id),
      known: () => knownLines({ doc: document, t, missing: missingPrerequisites(active.chapter, progress), onOpen: (id) => reopenChapter(id) }),
      onJourney: journeyForward(progress, playable.map((entry) => entry.id), CHAPTER) ? () => { ending = true; screens.chapter.exit(); } : null,
      onChange: save,
      stage3d: gl && { canvas: shell.canvas, scene: gl.scene, camera: gl.camera, requestRender: gl.requestRender, reducedMotion: () => motion.reduced() },
    }),
  };
  trackButtonHeight(document.getElementById('chapter-action'), document.getElementById('chapter'), ResizeObserver);
  if (gl) screens.lab = createLabScreen({ doc: document, t, names, scene: gl.scene, camera: gl.camera, requestRender: gl.requestRender, canvas: shell.canvas, seed });
  const savedChapter = () => snapshotOf(progress, CHAPTER);
  const home = createHome({
    doc: document,
    t,
    chapters: registry,
    lang,
    chooseLang,
    shell,
    hasLab: Boolean(screens.lab),
    depth: () => settings.depth ?? 'explorer',
    openChapter: (id) => {
      if (id !== CHAPTER) return switchChapter(id);
      const saved = savedChapter();
      openScreen('chapter', saved?.stage === 'history' ? { ...saved, stage: 'explore', finished: true } : saved);
    },
    openEnd: () => openScreen('end'),
    openQubit: () => openScreen('qubit'),
    openLab: () => openScreen('lab'),
    onHowToPlay: () => onboarding.replay(),
  });
  let current = null, reopening = false, held = false, reopenTarget, ending = false;
  const onboarding = createOnboarding({ doc: document, t, storage, guide, reducedMotion: () => motion.reduced(), place: () => ({ screen: current ?? 'home', chapter: CHAPTER, ...(current === 'chapter' ? screens.chapter.state() : {}) }) });
  function save() {
    if (current !== 'chapter' || held) return;
    const snapshot = screens.chapter.snapshot();
    const notebook = screens.chapter.notebook();
    progress = withChapter(progress, CHAPTER, snapshot, notebook);
    saveProgress(storage, CHAPTER, snapshot, notebook, progress.others);
  }

  function chooseDepth(depth) {
    settings.depth = depth;
    saveSettings(storage, settings);
    screens[current]?.refresh?.();
  }

  function chooseLang(next) {
    if (next === lang) return;
    settings.lang = next;
    saveSettings(storage, settings);
    if (current !== 'chapter') return location.reload();
    save();
    reopenChapter();
  }

  function reopenChapter(chapter) { reopening = true; reopenTarget = chapter; screens.chapter.exit(); }
  function switchChapter(id) { route.replace({ screen: 'shell', resume: 'chapter', chapter: id }); location.reload(); }
  function replaceProgress(next) { if (held) return true; const merged = withChapter(progress, next.chapter, next.snapshot, next.notebook); if (!saveProgress(storage, next.chapter, next.snapshot, next.notebook, merged.others)) return false; held = true; reopenChapter(); return true; }

  function showShell() {
    for (const screen of Object.values(screens)) screen.close();
    current = null;
    home.show(progress);
  }

  function openScreen(name, snapshot = null, push = true) {
    if (push) route.push(snapshot ? { screen: name, stage: resumeStage(snapshot.stage) } : { screen: name });
    current = name;
    screens[name].open(snapshot);
    home.hide();
    shell.hideMainAction();
  }

  function onState(state) {
    if (!screens[state.screen] && reopening) { route.replace({ screen: 'shell', resume: 'chapter', chapter: reopenTarget }); return location.reload(); }
    if (!screens[state.screen]) { showShell(); if (ending) { ending = false; openScreen('end'); } return; }
    if (state.screen === current) return screens[current].navigate?.(state);
    openScreen(state.screen, state.screen === 'chapter' ? savedChapter() : null, false);
    if (state.screen === 'chapter') screens.chapter.navigate(state);
  }
  const route = createNavigator({ win: window, onState });
  const resume = history.state?.resume === 'chapter' && (savedChapter() !== null || history.state.chapter === CHAPTER);
  route.start({ screen: 'shell' });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  window.addEventListener('pagehide', save);
  requestPersistence(navigator);

  installGameHook({ win: window, revision: REVISION, shell, screens, current: () => current, gl, useManualTime });

  showShell();
  onboarding.start();
  if (resume) openScreen('chapter', savedChapter());
  watchThemeColor(document, window);
}

start().catch((error) => console.error(error));

registerServiceWorker(navigator, document);
