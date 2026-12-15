import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  RingGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { solid } from './bench-models.js';
import { createTracker } from './tracker.js';
import { ndcToScreen, rectOf } from './bench-pick.js';
import {
  CAVITY,
  EXPLORE_PITCH,
  EXPLORE_SUN,
  EXPLORE_YAW,
  TUBE_SEGMENTS,
  exploreOffsetY,
  exploreScale,
} from './explore-view.js';

const TUBE_COLOUR = 0x4a4d52;
const GROUND_COLOUR = 0x666666;
const FACE_COLOUR = 0x6a6e75;
const LIGHT_SHADE = Object.freeze({ name: 'light', side: TUBE_COLOUR, ground: GROUND_COLOUR });
const DARK_SHADE = Object.freeze({ name: 'dark', side: 0x55585e, ground: 0xffffff });
const DARK_LIGHTNESS = 0.5;
const RIM_COLOUR = 0x1a1b1d;
const RIM_LIFT = 0.001;
const HOLE_LIFT = 0.002;

function shadeFor(background) {
  return background.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace).l < DARK_LIGHTNESS ? DARK_SHADE : LIGHT_SHADE;
}

function build(scene) {
  const tracker = createTracker();
  const group = new Group();
  group.rotation.x = EXPLORE_PITCH;
  group.rotation.y = EXPLORE_YAW;

  const tubeGeometry = new CylinderGeometry(CAVITY.radius, CAVITY.radius, CAVITY.length, TUBE_SEGMENTS);
  tubeGeometry.rotateX(Math.PI / 2);
  const tube = solid(tracker.track, tubeGeometry, TUBE_COLOUR);
  const side = tube.material;
  const face = tracker.track(new MeshLambertMaterial({ color: FACE_COLOUR }));
  tube.material = [tube.material, face, face];

  const rim = solid(tracker.track, new RingGeometry(CAVITY.hole, CAVITY.hole + CAVITY.rim, 48), RIM_COLOUR);
  rim.position.z = CAVITY.length / 2 + RIM_LIFT;

  const hole = new Mesh(
    tracker.track(new CircleGeometry(CAVITY.hole, 48)),
    tracker.track(new MeshBasicMaterial({ toneMapped: false })),
  );
  hole.position.z = CAVITY.length / 2 + HOLE_LIFT;

  const hemisphere = new HemisphereLight(0xffffff, GROUND_COLOUR, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(...EXPLORE_SUN);
  group.add(tube, rim, hole, hemisphere, sun);

  const previousBackground = scene.background;
  return { tracker, group, hole, side, hemisphere, shade: LIGHT_SHADE, colour: null, previousBackground };
}

export function createExploreScene({ scene, camera, requestRender }) {
  let session = null;
  let lastFrame = null;

  function setColour(colour) {
    if (!session || typeof colour !== 'string' || colour === '') return;
    session.colour = colour;
    session.hole.material.color.set(colour);
    requestRender();
  }

  function setBackground(background) {
    if (!session || typeof background !== 'string' || background === '') return;
    scene.background = new Color(background);
    session.shade = shadeFor(scene.background);
    session.side.color.setHex(session.shade.side);
    session.hemisphere.groundColor.setHex(session.shade.ground);
    requestRender();
  }

  function fit(aspect, halfHeight, distance) {
    lastFrame = { aspect, halfHeight, distance };
    if (!session) return;
    session.group.scale.setScalar(exploreScale(lastFrame));
    session.group.position.y = exploreOffsetY(halfHeight);
    requestRender();
  }

  function show({ colour, background, aspect, halfHeight, distance }) {
    if (!session) {
      session = build(scene);
      scene.add(session.group);
    }
    setColour(colour);
    setBackground(background);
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

  function holeRect(frame) {
    if (!session) return null;
    const { group, hole } = session;
    group.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const r = CAVITY.hole;
    const edges = [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0]];
    const points = edges.map((edge) =>
      ndcToScreen(hole.localToWorld(new Vector3(...edge)).project(camera).toArray(), frame),
    );
    return rectOf(points);
  }

  function state() {
    return {
      shown: session !== null,
      colour: session ? session.colour : null,
      shade: session ? session.shade.name : null,
    };
  }

  return Object.freeze({
    show,
    setColour,
    setBackground,
    fit,
    hide,
    holeRect,
    state,
  });
}
