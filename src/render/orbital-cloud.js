import { Group, Plane, Quaternion, Vector3 } from 'three';
import { createPointsObject, disposeObject } from './events-object.js';

const HALF_PI = Math.PI / 2;
const SCREEN_VERTICAL = new Vector3(0, 1, 0);
const SCREEN_HORIZONTAL = new Vector3(1, 0, 0);
const WORLD_X = new Vector3(1, 0, 0);
const WORLD_Z = new Vector3(0, 0, 1);
const OPENING_TILT = 0.35;

export function createOrbitalCloud({ scene, requestRender, max }) {
  const group = new Group();
  group.rotation.x = -HALF_PI;
  const yawTurn = new Quaternion();
  const pitchTurn = new Quaternion();
  group.quaternion.premultiply(pitchTurn.setFromAxisAngle(WORLD_X, OPENING_TILT));
  group.quaternion.premultiply(yawTurn.setFromAxisAngle(WORLD_Z, OPENING_TILT));
  const cloud = createPointsObject(max);
  group.add(cloud.points);
  const front = new Plane(new Vector3(0, 0, 1), 0);
  const back = new Plane(new Vector3(0, 0, -1), 0);
  let slice = null;

  function changed() {
    requestRender();
  }

  function applySlice() {
    const material = cloud.points.material;
    if (slice === null) {
      material.clippingPlanes = null;
    } else {
      front.constant = slice * group.scale.x;
      back.constant = slice * group.scale.x;
      material.clippingPlanes = [front, back];
    }
    material.needsUpdate = true;
    changed();
  }

  return Object.freeze({
    show() {
      scene.add(group);
      changed();
    },
    hide() {
      scene.remove(group);
      disposeObject(cloud.points);
      changed();
    },
    reset(extent) {
      cloud.reset();
      group.scale.setScalar(1 / extent);
      if (slice !== null) applySlice();
      changed();
    },
    append(positions, colors) {
      cloud.append(positions, colors);
      changed();
    },
    rotate(dyaw, dpitch) {
      group.quaternion.premultiply(yawTurn.setFromAxisAngle(SCREEN_VERTICAL, dyaw));
      group.quaternion.premultiply(pitchTurn.setFromAxisAngle(SCREEN_HORIZONTAL, dpitch));
      changed();
    },
    setSlice(half) {
      slice = half;
      applySlice();
    },
    slice() {
      return slice;
    },
    orientation() {
      return group.quaternion.toArray();
    },
    count: cloud.count,
    dispose() {
      scene.remove(group);
      disposeObject(cloud.points);
    },
  });
}
