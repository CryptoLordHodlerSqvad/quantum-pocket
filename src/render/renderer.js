import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { drawingSize } from './drawing-size.js';
import { createOnDemand } from './on-demand.js';
import { CAMERA_DISTANCE, CAMERA_FOV } from './camera-view.js';

const NEAR = 0.1;
const FAR = 1000;

export function createRenderer(canvas, { doc = document, win = window } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: false });
  renderer.localClippingEnabled = true;
  const scene = new Scene();
  const camera = new PerspectiveCamera(CAMERA_FOV, 1, NEAR, FAR);
  camera.position.z = CAMERA_DISTANCE;
  const onDemand = createOnDemand({
    draw: () => renderer.render(scene, camera),
    raf: (callback) => win.requestAnimationFrame(callback),
    doc,
  });
  const { requestRender } = onDemand;

  function resize() {
    if (canvas.clientWidth === 0 || canvas.clientHeight === 0) return;
    const { width, height } = drawingSize(
      canvas.clientWidth,
      canvas.clientHeight,
      win.devicePixelRatio,
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    requestRender();
  }

  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', requestRender);

  function info() {
    const { render, memory } = renderer.info;
    return {
      frame: onDemand.frames(),
      calls: render.calls,
      triangles: render.triangles,
      geometries: memory.geometries,
      textures: memory.textures,
      programs: renderer.info.programs?.length ?? 0,
    };
  }

  return Object.freeze({ renderer, scene, camera, requestRender, info });
}

// three.js r187 reports a missing WebGL2 context only through this message.
const NO_CONTEXT = 'Error creating WebGL context';

export function tryCreateRenderer(canvas, options) {
  try {
    return createRenderer(canvas, options);
  } catch (error) {
    if (error instanceof Error && error.message.includes(NO_CONTEXT)) return null;
    throw error;
  }
}
