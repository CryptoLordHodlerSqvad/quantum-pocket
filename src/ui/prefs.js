import { saveSettings } from '../state/settings.js';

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

  return {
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
