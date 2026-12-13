import { Color } from 'three';
import { createOrbitalCloud } from './orbital-cloud.js';

export function createCloudScene({ scene, requestRender, max }) {
  const cloud = createOrbitalCloud({ scene, requestRender, max });
  let shown = false;
  let previousBackground = null;

  function setBackground(background) {
    if (!shown || typeof background !== 'string' || background === '') return;
    scene.background = new Color(background);
    requestRender();
  }

  function show({ background }) {
    if (!shown) {
      previousBackground = scene.background;
      shown = true;
    }
    setBackground(background);
    cloud.show();
  }

  function hide() {
    if (!shown) return;
    cloud.hide();
    scene.background = previousBackground;
    shown = false;
    requestRender();
  }

  return Object.freeze({
    show,
    setColour() {},
    fit() {},
    holeRect() {
      return null;
    },
    setBackground,
    hide,
    reset: cloud.reset,
    append: cloud.append,
    rotate: cloud.rotate,
    setSlice: cloud.setSlice,
    count: cloud.count,
    state() {
      return {
        shown,
        points: cloud.count(),
        slice: cloud.slice(),
        orientation: cloud.orientation(),
      };
    },
  });
}
