import { BENCH_VIEWS, saveSettings } from '../state/settings.js';

export function createPrefs({ settings, storage, motion, sound, lang, chooseLang, transfer }) {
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

  function chooseBenchView(view) {
    if (!BENCH_VIEWS.includes(view)) return;
    settings.benchView = view;
    saveSettings(storage, settings);
  }

  return {
    benchView: () => settings.benchView ?? 'schematic',
    chooseBenchView,
    soundOn: () => settings.sound,
    chooseSound,
    motionReduced: () => motion.reduced(),
    motionSystem: () => motion.system(),
    watchMotion: (fn) => motion.watch(fn),
    chooseMotion,
    lang: () => lang,
    chooseLang,
    transfer,
  };
}
