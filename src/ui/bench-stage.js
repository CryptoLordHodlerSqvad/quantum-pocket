import { createBenchScene } from '../render/bench-scene.js';
import { pickPlace } from '../render/bench-pick.js';
import { listenForTaps } from './bench-tap.js';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function createBenchStage({ doc, canvas, scene, camera, requestRender, places, onPick }) {
  const element = doc.createElement('div');
  element.className = 'bench-stage';
  element.setAttribute('aria-hidden', 'true');

  const benchScene = createBenchScene({ scene, camera, requestRender });
  const view = doc.defaultView;
  let shown = false;
  let observer = null;
  let media = null;
  let stopTaps = null;
  let litPlaces = [];

  function tapAt(x, y) {
    const rects = benchScene.tapRects(element.getBoundingClientRect());
    const place = pickPlace(rects, x, y, litPlaces);
    if (place) onPick(place);
  }

  function background() {
    return view.getComputedStyle(element).backgroundColor;
  }

  function accent() {
    return view.getComputedStyle(element).getPropertyValue('--accent').trim();
  }

  function aspect() {
    const { width, height } = element.getBoundingClientRect();
    return height === 0 ? 1 : width / height;
  }

  function halfHeight() {
    return camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
  }

  function onColourSchemeChange() {
    benchScene.setBackground(background());
    benchScene.setAccent(accent());
  }

  function startObserving() {
    observer = new ResizeObserver(() => {
      benchScene.fit(aspect(), halfHeight(), camera.position.z);
      benchScene.setBackground(background());
      benchScene.setAccent(accent());
    });
    observer.observe(element);
    media = view.matchMedia(DARK_QUERY);
    media.addEventListener('change', onColourSchemeChange);
    stopTaps = listenForTaps(element, tapAt);
  }

  function stopObserving() {
    observer.disconnect();
    media.removeEventListener('change', onColourSchemeChange);
    stopTaps();
    observer = null;
    media = null;
    stopTaps = null;
  }

  function show(slots, lit = []) {
    litPlaces = lit;
    if (!shown) {
      shown = true;
      element.append(canvas);
      benchScene.show({
        slots,
        places,
        lit,
        background: background(),
        accent: accent(),
        aspect: aspect(),
        halfHeight: halfHeight(),
        distance: camera.position.z,
      });
      startObserving();
      return;
    }
    benchScene.setSlots(slots, lit);
  }

  function hide() {
    if (!shown) return;
    shown = false;
    litPlaces = [];
    benchScene.hide();
    stopObserving();
    doc.getElementById('app').prepend(canvas);
  }

  return Object.freeze({
    element,
    show,
    hide,
    state: () => ({
      ...benchScene.state(),
      taps: shown ? benchScene.tapRects(element.getBoundingClientRect()) : {},
    }),
  });
}
