import { Group } from 'three';
import { createPointsObject, disposeObject } from './events-object.js';

const HALF_PI = Math.PI / 2;

export function createOrbitalCloud({ scene, requestRender, max }) {
  const group = new Group();
  const cloud = createPointsObject(max);
  group.add(cloud.points);

  function changed() {
    requestRender();
  }

  return Object.freeze({
    show() {
      scene.add(group);
      changed();
    },
    hide() {
      scene.remove(group);
      changed();
    },
    reset(extent) {
      cloud.reset();
      group.scale.setScalar(1 / extent);
      changed();
    },
    append(positions, colors) {
      cloud.append(positions, colors);
      changed();
    },
    rotate(dyaw, dpitch) {
      group.rotation.y += dyaw;
      group.rotation.x = Math.max(-HALF_PI, Math.min(HALF_PI, group.rotation.x + dpitch));
      changed();
    },
    count: cloud.count,
    dispose() {
      scene.remove(group);
      disposeObject(cloud.points);
    },
  });
}
