import {
  Box3,
  Color,
  Group,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import { blackbodyBench } from './scenes/ch01-blackbody.js';
import { VIEW_PITCH, VIEW_YAW, frameView, modelVisibility, placeLooks } from './bench-layout.js';
import { boxCorners, rotatedBounds } from './bench-bounds.js';
import { createTracker } from './tracker.js';
import { ndcToScreen, padRect, rectOf } from './bench-pick.js';

const isText = (value) => typeof value === 'string' && value !== '';

function forEachMesh(object, callback) {
  object.traverse((node) => {
    if (node.isMesh) callback(node);
  });
}

function setVisible(object, visible) {
  if (object.visible === visible) return false;
  object.visible = visible;
  return true;
}

function build(scene, models) {
  const tracker = createTracker();
  const group = new Group();
  const { parts, targets, variants = {} } = models(tracker.track);
  group.add(...parts);
  const local = new Box3().setFromObject(group, true);
  const min = local.min.toArray();
  const max = local.max.toArray();
  group.rotation.x = VIEW_PITCH;
  group.rotation.y = VIEW_YAW;
  const { centre, corners } = rotatedBounds(min, max, VIEW_YAW);
  return {
    tracker,
    group,
    min,
    max,
    yaw: VIEW_YAW,
    centre,
    corners,
    ghost: tracker.track(new MeshLambertMaterial()),
    lit: tracker.track(new MeshLambertMaterial()),
    targets,
    variants,
    previousBackground: scene.background,
  };
}

export function createBenchScene({ scene, camera, requestRender, models = blackbodyBench }) {
  let session = null;
  let slots = {};
  let places = [];
  let lit = [];
  let lastFrame = null;
  let lastPalette = null;

  function applySlots() {
    if (!session) return false;
    const looks = placeLooks(slots, places, lit);
    const shown = modelVisibility(slots, Object.keys(session.targets), Object.keys(session.variants));
    let changed = false;
    for (const [place, instrument] of Object.entries(session.targets)) {
      changed = setVisible(instrument, shown.targets[place]) || changed;
      forEachMesh(instrument, (mesh) => {
        const next = looks[place] === 'mounted' ? mesh.userData.solid : session[looks[place]];
        if (mesh.material === next) return;
        mesh.material = next;
        changed = true;
      });
    }
    for (const [id, variant] of Object.entries(session.variants)) {
      changed = setVisible(variant, shown.variants[id]) || changed;
      if (!shown.variants[id]) continue;
      forEachMesh(variant, (mesh) => {
        if (mesh.material === mesh.userData.solid) return;
        mesh.material = mesh.userData.solid;
        changed = true;
      });
    }
    return changed;
  }

  function setSlots(next, nextLit = []) {
    slots = next;
    lit = nextLit;
    if (applySlots()) requestRender();
  }

  function setPalette(palette) {
    if (!session || typeof palette !== 'object' || palette === null) return;
    lastPalette = palette;
    if (isText(palette.background)) scene.background = new Color(palette.background);
    forEachMesh(session.group, (mesh) => {
      if (isText(palette[mesh.userData.role])) mesh.userData.solid.color.set(palette[mesh.userData.role]);
    });
    if (isText(palette.ghost)) session.ghost.color.set(palette.ghost);
    if (isText(palette.lit)) session.lit.color.set(palette.lit);
    requestRender();
  }

  function fit(aspect, halfHeight, distance) {
    lastFrame = [aspect, halfHeight, distance];
    if (!session) return;
    const { scale, offset } = frameView(session.corners, { aspect, halfHeight, distance });
    const { centre, group } = session;
    group.scale.setScalar(scale);
    group.position.set(
      -centre[0] * scale + offset[0],
      -centre[1] * scale + offset[1],
      -centre[2] * scale,
    );
    requestRender();
  }

  function applyCrop(zoom, { x, y, width, height }) {
    if (zoom > 1 && width > 0 && height > 0) {
      camera.setViewOffset(width, height, x * width, y * height, width / zoom, height / zoom);
    } else {
      camera.clearViewOffset();
    }
  }

  function setView({ yaw, zoom, x, y, width, height }) {
    if (!session) return;
    const radians = (yaw * Math.PI) / 180;
    const { group, min, max } = session;
    session.yaw = radians;
    group.rotation.y = radians;
    Object.assign(session, rotatedBounds(min, max, radians));
    if (lastFrame) fit(...lastFrame);
    applyCrop(zoom, { x, y, width, height });
    requestRender();
  }

  function show({ slots: nextSlots, places: nextPlaces, lit: nextLit, palette, aspect, halfHeight, distance }) {
    places = nextPlaces;
    if (!session) {
      session = build(scene, models);
      scene.add(session.group);
      setPalette(palette);
    }
    setSlots(nextSlots, nextLit);
    fit(aspect, halfHeight, distance);
    requestRender();
  }

  function hide() {
    if (!session) return;
    scene.remove(session.group);
    scene.background = session.previousBackground;
    camera.clearViewOffset();
    session.tracker.disposeAll();
    session = null;
    requestRender();
  }

  function tapRects(frame) {
    if (!session) return {};
    session.group.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const rects = {};
    for (const [place, target] of Object.entries(session.targets)) {
      const box = new Box3().setFromObject(target);
      const corners = boxCorners(box.min.toArray(), box.max.toArray())
        .map((c) => new Vector3(...c))
        .map((corner) => ndcToScreen(corner.project(camera).toArray(), frame));
      rects[place] = padRect(rectOf(corners));
    }
    return rects;
  }

  function state() {
    return {
      shown: session !== null,
      places: session ? placeLooks(slots, places, lit) : {},
      palette: session ? lastPalette : null,
    };
  }

  return Object.freeze({
    show,
    setSlots,
    fit,
    setView,
    setPalette,
    hide,
    state,
    tapRects,
  });
}
