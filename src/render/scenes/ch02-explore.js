import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from 'three';
import { discGeometry, solid } from '../bench-models.js';
import { createTracker } from '../tracker.js';
import { EXPLORE_PITCH, EXPLORE_YAW, exploreOffsetY, exploreScale } from '../explore-view.js';

const TUBE = Object.freeze({ radius: 0.5, length: 1.6, segments: 64 });
const DISC = Object.freeze({ radius: 0.35, x: 0.5 });
const BEAM = Object.freeze({ from: -1.5, to: DISC.x, height: 0.16, depth: 0.01 });
const TUBE_OPACITY = 0.3;
const CRYSTAL = 0xe9eef2;
const METAL = 0x8c8f94;

function buildTube(track) {
  const geometry = new CylinderGeometry(TUBE.radius, TUBE.radius, TUBE.length, TUBE.segments);
  geometry.rotateZ(Math.PI / 2);
  const material = track(
    new MeshLambertMaterial({
      color: CRYSTAL,
      transparent: true,
      opacity: TUBE_OPACITY,
      depthWrite: false,
    }),
  );
  return new Mesh(track(geometry), material);
}

function buildDisc(track) {
  const disc = solid(track, discGeometry(DISC.radius, 48), METAL);
  disc.position.x = DISC.x;
  disc.rotation.y = Math.PI;
  return disc;
}

function buildBeam(track) {
  const geometry = new BoxGeometry(BEAM.to - BEAM.from, BEAM.height, BEAM.depth);
  const material = track(new MeshBasicMaterial({ toneMapped: false }));
  const beam = new Mesh(track(geometry), material);
  beam.position.x = (BEAM.from + BEAM.to) / 2;
  beam.visible = false;
  return beam;
}

function build(scene) {
  const tracker = createTracker();
  const group = new Group();
  group.rotation.x = EXPLORE_PITCH;
  group.rotation.y = EXPLORE_YAW;

  const hemisphere = new HemisphereLight(0xffffff, 0x666666, 2);
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(-2, 3, 4);
  const beam = buildBeam(tracker.track);
  group.add(buildTube(tracker.track), buildDisc(tracker.track), beam, hemisphere, sun);

  return {
    tracker,
    group,
    beam,
    colour: null,
    previousBackground: scene.background,
  };
}

export function createPhotoExploreScene({ scene, camera, requestRender }) {
  let session = null;
  let lastFrame = null;

  function setColour(colour) {
    if (!session) return;
    const shown = typeof colour === 'string';
    session.colour = shown ? colour : null;
    session.beam.visible = shown;
    if (shown) session.beam.material.color.set(colour);
    requestRender();
  }

  function setBackground(background) {
    if (!session || typeof background !== 'string' || background === '') return;
    scene.background = new Color(background);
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

  function holeRect() {
    return null;
  }

  function state() {
    return { shown: session !== null, colour: session ? session.colour : null };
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
