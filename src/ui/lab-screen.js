import { createLab, explainValues } from './lab.js';
import { INITIAL_STATE, orbitalName } from './orbital-state.js';
import { ORBITAL_KIND } from '../engine/hydrogen.js';
import { createOrbitalCloud } from '../render/orbital-cloud.js';

const POINTS = 20000;
const BATCH = 2000;
const RAD_PER_PX = 0.01;

export function createLabScreen({ doc, t, names, scene, camera, requestRender, canvas, seed }) {
  const cloud = createOrbitalCloud({ scene, requestRender, max: POINTS });
  bindDrag(canvas, cloud.rotate);

  const worker = new Worker(new URL('../workers/orbital.worker.js', import.meta.url), {
    type: 'module',
  });
  let requestId = 0;
  let extent = extentOf(INITIAL_STATE.n);

  const lab = createLab({
    doc,
    t,
    names,
    onChange: sample,
    onRotate: cloud.rotate,
    onBack: () => history.back(),
  });
  lab.setViewWidth(viewWidth());
  new ResizeObserver(() => lab.setViewWidth(viewWidth())).observe(canvas);

  worker.addEventListener('message', ({ data }) => {
    if (data.id !== requestId) return;
    cloud.append(data.positions, data.colors);
    lab.setPoints(cloud.count());
  });

  function bindDrag(target, onRotate) {
    let activePointer = null;
    let last = null;
    target.addEventListener('pointerdown', (event) => {
      if (activePointer !== null) return;
      activePointer = event.pointerId;
      last = { x: event.clientX, y: event.clientY };
    });
    target.addEventListener('pointermove', (event) => {
      if (event.pointerId !== activePointer) return;
      onRotate((event.clientX - last.x) * RAD_PER_PX, (event.clientY - last.y) * RAD_PER_PX);
      last = { x: event.clientX, y: event.clientY };
    });
    const release = (event) => {
      if (event.pointerId === activePointer) activePointer = null;
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  }

  function extentOf(n) {
    return 4 * n * n + 6;
  }

  function viewWidth() {
    const halfHeight = camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
    return Math.round(2 * halfHeight * camera.aspect * extent);
  }

  function sample({ n, l, m }) {
    requestId += 1;
    extent = extentOf(n);
    cloud.reset(extent);
    lab.setPoints(0);
    lab.setViewWidth(viewWidth());
    worker.postMessage({ id: requestId, n, l, m, seed, count: POINTS, batch: BATCH });
  }

  return Object.freeze({
    open() {
      lab.open();
      cloud.show();
      sample(lab.state());
    },
    close() {
      requestId += 1;
      worker.postMessage({ id: requestId, stop: true });
      lab.close();
      cloud.hide();
    },
    state() {
      const values = lab.state();
      const explain = explainValues(values);
      return {
        ...values,
        nodes: explain.nodes,
        energyEv: explain.energy,
        viewWidth: viewWidth(),
        name: orbitalName(values, names),
        kind: ORBITAL_KIND,
        points: cloud.count(),
        orientation: cloud.orientation(),
      };
    },
  });
}
