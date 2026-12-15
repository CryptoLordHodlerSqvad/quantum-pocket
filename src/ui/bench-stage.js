import { createBenchScene } from '../render/bench-scene.js';
import { readPalette } from '../render/bench-palette.js';
import { benchModelsFor } from '../render/scenes/index.js';
import { pickPlace } from '../render/bench-pick.js';
import { listenForTaps } from './bench-tap.js';
import { listenForOrbit } from './bench-orbit.js';
import { createStageView } from './bench-stage-view.js';
import { createViewButtons } from './bench-view-buttons.js';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function createBenchStage({
  doc,
  canvas,
  scene,
  camera,
  requestRender,
  places,
  onPick,
  reducedMotion = () => false,
  viewLabels,
  engine = 'radiation',
}) {
  const element = doc.createElement('div');
  element.className = 'bench-stage';
  const benchScene = createBenchScene({ scene, camera, requestRender, models: benchModelsFor(engine) });
  const win = doc.defaultView;
  const buttons = createViewButtons(doc, viewLabels, (kind) => (kind === 'reset' ? stageView.goHome() : stageView.nudge(kind)));
  element.append(buttons.element);
  const stageView = createStageView({ win, element, benchScene, reducedMotion, buttons });
  let shown = false;
  let observer = null;
  let media = null;
  let stopTaps = null;
  let stopOrbit = null;
  let litPlaces = [];

  function tapAt(x, y, time) {
    if (doc.elementFromPoint(x, y)?.closest('.bench-view')) return;
    const rects = benchScene.tapRects(element.getBoundingClientRect());
    const place = pickPlace(rects, x, y, litPlaces);
    if (place) {
      stageView.forgetTap();
      onPick(place);
    } else {
      stageView.emptyTap(x, y, time);
    }
  }

  function background() {
    return win.getComputedStyle(element).backgroundColor;
  }

  function palette() {
    const style = win.getComputedStyle(element);
    return { background: background(), ...readPalette((token) => style.getPropertyValue(token)) };
  }

  function aspect() {
    const { width, height } = element.getBoundingClientRect();
    return height === 0 ? 1 : width / height;
  }

  function halfHeight() {
    return camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
  }

  function onColourSchemeChange() {
    benchScene.setPalette(palette());
  }

  function startObserving() {
    observer = new ResizeObserver(() => {
      benchScene.fit(aspect(), halfHeight(), camera.position.z);
      benchScene.setPalette(palette());
      stageView.apply();
    });
    observer.observe(element);
    media = win.matchMedia(DARK_QUERY);
    media.addEventListener('change', onColourSchemeChange);
    stopTaps = listenForTaps(element, tapAt);
    stopOrbit = listenForOrbit(element, { onTurn: stageView.onTurn, onPinch: stageView.onPinch });
  }

  function stopObserving() {
    observer.disconnect();
    media.removeEventListener('change', onColourSchemeChange);
    stopTaps();
    stopOrbit();
    observer = null;
    media = null;
    stopTaps = null;
    stopOrbit = null;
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
        palette: palette(),
        aspect: aspect(),
        halfHeight: halfHeight(),
        distance: camera.position.z,
      });
      stageView.setHome();
      startObserving();
      return;
    }
    benchScene.setSlots(slots, lit);
  }

  function hide() {
    if (!shown) return;
    shown = false;
    litPlaces = [];
    stageView.stop();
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
      view: stageView.state(),
    }),
  });
}
