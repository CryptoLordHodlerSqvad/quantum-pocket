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
import { VIEW_PITCH, VIEW_YAW, fitToView, placeLooks } from './bench-layout.js';
import { createTracker } from './tracker.js';

const GHOST_COLOUR = 0x9a9a9a;

function forEachMesh(object, callback) {
  object.traverse((node) => {
    if (node.isMesh) callback(node);
  });
}

function benchBounds(group) {
  group.updateMatrixWorld(true);
  const box = new Box3().setFromObject(group);
  const centre = box.getCenter(new Vector3());
  const corners = [];
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        corners.push([x - centre.x, y - centre.y, z - centre.z]);
      }
    }
  }
  return { centre, corners };
}

function build(scene) {
  const tracker = createTracker();
  const group = new Group();
  group.rotation.x = VIEW_PITCH;
  group.rotation.y = VIEW_YAW;
  const cavity = buildCavity(tracker.track);
  const detector = buildDetector(tracker.track);
  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  group.add(buildTable(tracker.track), cavity, detector, hemisphere, sun);
  const { centre, corners } = benchBounds(group);
  return {
    tracker,
    group,
    centre,
    corners,
    ghost: tracker.track(new MeshLambertMaterial({ color: GHOST_COLOUR })),
    targets: { source: cavity, detector },
    previousBackground: scene.background,
  };
}

export function createBenchScene({ scene, requestRender }) {
  let session = null;
  let slots = {};
  let places = [];

  function applySlots() {
    if (!session) return false;
    const looks = placeLooks(slots, places);
    let changed = false;
    for (const [place, instrument] of Object.entries(session.targets)) {
      forEachMesh(instrument, (mesh) => {
        const next = looks[place] === 'mounted' ? mesh.userData.solid : session.ghost;
        if (mesh.material === next) return;
        mesh.material = next;
        changed = true;
      });
    }
    return changed;
  }

  function setSlots(next) {
    slots = next;
    if (applySlots()) requestRender();
  }

  function setBackground(background) {
    if (!session || typeof background !== 'string' || background === '') return;
    scene.background = new Color(background);
    requestRender();
  }

  function fit(aspect, halfHeight, distance) {
    if (!session) return;
    const s = fitToView(session.corners, { aspect, halfHeight, distance });
    session.group.scale.setScalar(s);
    session.group.position.copy(session.centre).multiplyScalar(-s);
    requestRender();
  }

  function show({ slots: nextSlots, places: nextPlaces, background, aspect, halfHeight, distance }) {
    places = nextPlaces;
    if (!session) {
      session = build(scene);
      scene.add(session.group);
      setBackground(background);
    }
    setSlots(nextSlots);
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

  function state() {
    let meshes = 0;
    if (session) forEachMesh(session.group, () => (meshes += 1));
    return {
      shown: session !== null,
      places: session ? placeLooks(slots, places) : {},
      meshes,
    };
  }

  return Object.freeze({ show, setSlots, fit, setBackground, hide, state });
}
