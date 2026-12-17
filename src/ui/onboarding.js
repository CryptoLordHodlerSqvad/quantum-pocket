import { createIntro } from './intro.js';
import { createGuideView } from './guide-view.js';
import { loadOnboarding, saveOnboarding } from '../state/onboarding.js';

export function createOnboarding({ doc, t, storage, guide, place, reducedMotion }) {
  const guideView = createGuideView({
    doc,
    t,
    guide,
    place,
    reducedMotion,
    onFinish: () => saveOnboarding(storage, 'done'),
  });
  const intro = createIntro({
    doc,
    t,
    onEnd: () => {
      saveOnboarding(storage, 'guide');
      guideView.start();
    },
  });

  function start() {
    const saved = loadOnboarding(storage);
    if (saved === null) intro.open();
    else if (saved === 'guide') guideView.start();
  }

  function replay() {
    guideView.stop();
    saveOnboarding(storage, null);
    intro.open();
  }

  function state() {
    return { onboarding: loadOnboarding(storage), intro: intro.state(), guide: guideView.state() };
  }

  return Object.freeze({ start, replay, state });
}
