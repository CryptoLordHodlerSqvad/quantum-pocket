import { createExploreScene } from '../render/explore-scene.js';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function createExploreStage({
  doc,
  canvas,
  scene,
  camera,
  requestRender,
  createScene = createExploreScene,
}) {
  const element = doc.createElement('div');
  element.className = 'explore-stage';
  const exploreScene = createScene({ scene, camera, requestRender });
  const win = doc.defaultView;
  let shown = false;
  let observer = null;
  let media = null;

  function background() {
    return win.getComputedStyle(element).backgroundColor;
  }

  function aspect() {
    const { width, height } = element.getBoundingClientRect();
    return height === 0 ? 1 : width / height;
  }

  function halfHeight() {
    return camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
  }

  function onColourSchemeChange() {
    exploreScene.setBackground(background());
  }

  function startObserving() {
    observer = new ResizeObserver(() => {
      exploreScene.fit(aspect(), halfHeight(), camera.position.z);
      exploreScene.setBackground(background());
    });
    observer.observe(element);
    media = win.matchMedia(DARK_QUERY);
    media.addEventListener('change', onColourSchemeChange);
  }

  function stopObserving() {
    observer.disconnect();
    media.removeEventListener('change', onColourSchemeChange);
    observer = null;
    media = null;
  }

  function show(colour) {
    if (shown) {
      exploreScene.setColour(colour);
      return;
    }
    shown = true;
    element.append(canvas);
    exploreScene.show({
      colour,
      background: background(),
      aspect: aspect(),
      halfHeight: halfHeight(),
      distance: camera.position.z,
    });
    startObserving();
  }

  function hide() {
    if (!shown) return;
    shown = false;
    stopObserving();
    exploreScene.hide();
    doc.getElementById('app').prepend(canvas);
  }

  return Object.freeze({
    element,
    show,
    hide,
    state: () => ({
      ...exploreScene.state(),
      hole: shown ? exploreScene.holeRect(element.getBoundingClientRect()) : null,
    }),
  });
}
