import {
  Box3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import { buildCavity, buildTable } from './bench-models.js';
import { buildDetector } from './bench-detector.js';
import { VIEW_PITCH, VIEW_YAW, frameView, placeLooks } from './bench-layout.js';
import { createTracker } from './tracker.js';
import { ndcToScreen, padRect, rectOf } from './bench-pick.js';

const GHOST_COLOUR = 0x9a9a9a;

function forEachMesh(object, callback) {
  object.traverse((node) => {
    if (node.isMesh) callback(node);
  });
}

function boxCorners(box) {
  const corners = [];
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        corners.push(new Vector3(x, y, z));
      }
    }
  }
  return corners;
}

function rotatedBounds(group, local) {
  group.rotation.x = VIEW_PITCH;
  group.rotation.y = VIEW_YAW;
  group.updateMatrixWorld(true);
  const points = boxCorners(local).map((point) => point.applyMatrix4(group.matrixWorld));
  const centre = points
    .reduce((sum, point) => sum.add(point), new Vector3())
    .divideScalar(points.length);
  const corners = points.map((p) => [p.x - centre.x, p.y - centre.y, p.z - centre.z]);
  return { centre, corners };
}

function build(scene) {
  const tracker = createTracker();
  const group = new Group();
  const cavity = buildCavity(tracker.track);
  const detector = buildDetector(tracker.track);
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  group.add(buildTable(tracker.track), cavity, detector, hemisphere, sun);
  const local = new Box3().setFromObject(group, true);
  const { centre, corners } = rotatedBounds(group, local);
  return {
    tracker,
    group,
    centre,
    corners,
    ghost: tracker.track(new MeshLambertMaterial({ color: GHOST_COLOUR })),
    lit: tracker.track(new MeshLambertMaterial()),
    targets: { source: cavity, detector },
    previousBackground: scene.background,
  };
}

export function createBenchScene({ scene, camera, requestRender }) {
  let session = null;
  let slots = {};
  let places = [];
  let lit = [];

  function applySlots() {
    if (!session) return false;
    const looks = placeLooks(slots, places, lit);
    let changed = false;
    for (const [place, instrument] of Object.entries(session.targets)) {
      forEachMesh(instrument, (mesh) => {
        const next = looks[place] === 'mounted' ? mesh.userData.solid : session[looks[place]];
        if (mesh.material === next) return;
        mesh.material = next;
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

  function setBackground(background) {
    if (!session || typeof background !== 'string' || background === '') return;
    scene.background = new Color(background);
    requestRender();
  }

  function setAccent(accent) {
    if (!session || typeof accent !== 'string' || accent === '') return;
    session.lit.color = new Color(accent);
    requestRender();
  }

  function fit(aspect, halfHeight, distance) {
    if (!session) return;
    const { scale, offset } = frameView(session.corners, { aspect, halfHeight, distance });
    const { centre, group } = session;
    group.scale.setScalar(scale);
    group.position.set(-centre.x * scale + offset[0], -centre.y * scale + offset[1], -centre.z * scale);
    requestRender();
  }

  function show({ slots: nextSlots, places: nextPlaces, lit: nextLit, background, accent, aspect, halfHeight, distance }) {
    places = nextPlaces;
    if (!session) {
      session = build(scene);
      scene.add(session.group);
      setBackground(background);
      setAccent(accent);
    }
    setSlots(nextSlots, nextLit);
    fit(aspect, halfHeight, distance);
    requestRender();
  }

  function hide() {
    if (!session) return;
    scene.remove(session.group);
    scene.background = session.previousBackground;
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
      const corners = boxCorners(new Box3().setFromObject(target)).map((corner) =>
        ndcToScreen(corner.project(camera).toArray(), frame),
      );
      rects[place] = padRect(rectOf(corners));
    }
    return rects;
  }

  function state() {
    let meshes = 0;
    if (session) forEachMesh(session.group, () => (meshes += 1));
    return {
      shown: session !== null,
      places: session ? placeLooks(slots, places, lit) : {},
      meshes,
    };
  }

  return Object.freeze({ show, setSlots, fit, setBackground, setAccent, hide, state, tapRects });
}
