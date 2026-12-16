import { createIntro } from './intro.js';
import { loadOnboarding, saveOnboarding } from '../state/onboarding.js';

export function createOnboarding({ doc, t, storage, guide, place }) {
  const started = () => {};
  const intro = createIntro({
    doc,
    t,
    onEnd: () => {
      saveOnboarding(storage, 'guide');
      started();
    },
  });

  function start() {
    if (loadOnboarding(storage) === null) intro.open();
  }

  function replay() {
    saveOnboarding(storage, null);
    intro.open();
  }

  function state() {
    return { onboarding: loadOnboarding(storage), intro: intro.state() };
  }

  return Object.freeze({ start, replay, state });
}
