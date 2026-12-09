import { Group } from 'three';
import { createPointsObject, disposeObject } from './events-object.js';

const HALF_PI = Math.PI / 2;

export function createOrbitalCloud({ scene, requestRender, max }) {
  const group = new Group();
  group.rotation.x = -HALF_PI;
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
      disposeObject(cloud.points);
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
      group.rotation.z += dyaw;
      group.rotation.x = Math.max(-Math.PI, Math.min(0, group.rotation.x + dpitch));
      changed();
    },
    count: cloud.count,
    dispose() {
      scene.remove(group);
      disposeObject(cloud.points);
    },
  });
}
