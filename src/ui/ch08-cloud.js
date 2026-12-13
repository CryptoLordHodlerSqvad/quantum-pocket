import { createCloudScene } from '../render/cloud-scene.js';
import { createExploreStage } from './explore-stage.js';
import { createCloudSampler } from './ch08-sampler.js';
import { cloudExtent } from './orbital-state.js';
import { pointsFor, shellCounts, sliceHalf } from '../chapters/ch08-explore.js';
import { radialNodes } from '../engine/hydrogen.js';

export const TURN_RAD = Math.PI / 6;

export function createCloudView({ doc, chapter, stage3d, seed, onPoints, createWorker }) {
  let scene = null;
  let stage = null;
  let sampler = null;
  let orbital = null;
  let sliceOn = false;
  let inside = 0;
  let near = 0;

  function ensure() {
    if (scene !== null) return;
    scene = createCloudScene({
      scene: stage3d.scene,
      requestRender: stage3d.requestRender,
      max: pointsFor(chapter, chapter.explore.orbitals.maxN),
    });
    stage = createExploreStage({ doc, ...stage3d, createScene: () => scene });
    sampler = createCloudSampler({ onBatch, createWorker });
  }

  function onBatch({ positions, colors }) {
    scene.append(positions, colors);
    const counts = shellCounts(positions, orbital.n, orbital.l);
    inside += counts.inside;
    near += counts.near;
    onPoints(scene.count());
  }

  function holds(next) {
    return orbital !== null && orbital.n === next.n && orbital.l === next.l && orbital.m === next.m;
  }

  function applySlice() {
    scene.setSlice(sliceOn ? sliceHalf(orbital.n) : null);
  }

  function sample(next) {
    orbital = next;
    inside = 0;
    near = 0;
    scene.reset(cloudExtent(next.n));
    applySlice();
    sampler.sample({ n: next.n, l: next.l, m: next.m, seed, count: pointsFor(chapter, next.n) });
  }

  return Object.freeze({
    mount(box, next, on) {
      ensure();
      box.append(stage.element);
      stage.show(null);
      sliceOn = on;
      if (holds(next)) {
        applySlice();
      } else {
        sample(next);
      }
    },
    setSlice(on) {
      sliceOn = on;
      if (scene !== null) applySlice();
    },
    turn(sign) {
      if (scene !== null) scene.rotate(sign * TURN_RAD, 0);
    },
    leave() {
      if (sampler === null) return;
      sampler.dispose();
      stage.hide();
      scene = null;
      stage = null;
      sampler = null;
      orbital = null;
      inside = 0;
      near = 0;
    },
    state() {
      const points = scene === null ? 0 : scene.count();
      const hasNode = orbital !== null && radialNodes(orbital.n, orbital.l).length > 0;
      return {
        points,
        inside: points > 0 && hasNode ? inside / points : null,
        near,
        slice: sliceOn,
        scene: scene === null ? null : { ...stage.state(), ...scene.state() },
      };
    },
  });
}
