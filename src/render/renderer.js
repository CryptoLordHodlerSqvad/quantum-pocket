import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { drawingSize } from './drawing-size.js';
import { createOnDemand } from './on-demand.js';

const FOV = 45;
const NEAR = 0.1;
const FAR = 1000;

/**
 * Creates the single WebGL renderer of a 3D screen, drawn on demand.
 * @param {HTMLCanvasElement} canvas
 * @param {{ doc?: Document, win?: Window }} [env]
 * @returns {Readonly<{ renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, requestRender: () => void, info: () => object }>}
 */
export function createRenderer(canvas, { doc = document, win = window } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: false });
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, NEAR, FAR);
  const onDemand = createOnDemand({
    draw: () => renderer.render(scene, camera),
    raf: (callback) => win.requestAnimationFrame(callback),
    doc,
  });
  const { requestRender } = onDemand;

  function resize() {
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
      frame: render.frame,
      calls: render.calls,
      triangles: render.triangles,
      geometries: memory.geometries,
      textures: memory.textures,
    };
  }

  return Object.freeze({ renderer, scene, camera, requestRender, info });
}
