import { REVISION } from 'three';
import { createShell } from './ui/shell.js';
import { trackButtonHeight } from './ui/button-reserve.js';
import { registerServiceWorker } from './sw/register.js';
import { applyLang, pickLanguage } from './i18n/lang.js';
import { loadDictionaries, loadOrbitalNames } from './i18n/load.js';
import { createTranslator } from './i18n/t.js';
import { createLab, explainValues } from './ui/lab.js';
import { INITIAL_STATE, orbitalName } from './ui/orbital-state.js';
import { ORBITAL_KIND } from './engine/hydrogen.js';
import { createRenderer } from './render/renderer.js';
import { createOrbitalCloud } from './render/orbital-cloud.js';

const POINTS = 20000;
const BATCH = 2000;
const CAMERA_DISTANCE = 3;
const DEFAULT_SEED = 1;
const MAX_SEED = 4294967295;
const RAD_PER_PX = 0.01;

const shell = createShell(document);
trackButtonHeight(document.getElementById('main-action'), document.documentElement, ResizeObserver);

const { scene, camera, requestRender, info } = createRenderer(shell.canvas);
camera.position.z = CAMERA_DISTANCE;
const cloud = createOrbitalCloud({ scene, requestRender, max: POINTS });
bindDrag(shell.canvas, cloud.rotate);
new ResizeObserver(() => lab?.setViewWidth(viewWidth())).observe(shell.canvas);

const seed = seedFrom(location.search);
const worker = new Worker(new URL('./workers/orbital.worker.js', import.meta.url), {
  type: 'module',
});
let requestId = 0;
let lab = null;
let extent = extentOf(INITIAL_STATE.n);
worker.addEventListener('message', ({ data }) => {
  if (data.id !== requestId) return;
  cloud.append(data.positions, data.colors);
  lab?.setPoints(cloud.count());
});

function bindDrag(canvas, onRotate) {
  let activePointer = null;
  let last = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (activePointer !== null) return;
    activePointer = event.pointerId;
    last = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', (event) => {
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

function seedFrom(search) {
  const value = Number(new URLSearchParams(search).get('seed') ?? DEFAULT_SEED);
  return Number.isInteger(value) && value >= 0 && value <= MAX_SEED ? value : DEFAULT_SEED;
}

function extentOf(n) {
  return 4 * n * n + 6;
}

function viewWidth() {
  const halfHeight = camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
  return Math.round(2 * halfHeight * camera.aspect * extent);
}

function updateViewWidth() {
  lab?.setViewWidth(viewWidth());
}

function sample({ n, l, m }) {
  requestId += 1;
  extent = extentOf(n);
  cloud.reset(extent);
  lab?.setPoints(0);
  updateViewWidth();
  worker.postMessage({ id: requestId, n, l, m, seed, count: POINTS, batch: BATCH });
}

async function start() {
  const lang = pickLanguage(navigator.languages);
  applyLang(document, lang);
  const [dictionaries, names] = await Promise.all([loadDictionaries(), loadOrbitalNames()]);
  const t = createTranslator({ dictionaries, lang });
  lab = createLab({
    doc: document,
    t,
    names,
    onChange: sample,
    onRotate: cloud.rotate,
    onBack: () => history.back(),
  });
  updateViewWidth();
  let labOpen = false;

  function showShell() {
    labOpen = false;
    requestId += 1;
    worker.postMessage({ id: requestId, stop: true });
    lab.close();
    cloud.hide();
    shell.setMainAction(t('action.lab'), openLab);
  }

  function openLab() {
    history.pushState({ screen: 'lab' }, '');
    labOpen = true;
    lab.open();
    cloud.show();
    shell.hideMainAction();
    sample(lab.state());
  }

  window.addEventListener('popstate', () => {
    if (labOpen) showShell();
  });

  const hook = Object.freeze({
    render_game_to_text() {
      if (!labOpen) {
        return JSON.stringify({
          screen: 'shell',
          three: REVISION,
          ...shell.state(),
          render: info(),
        });
      }
      const state = lab.state();
      const explain = explainValues(state);
      return JSON.stringify({
        screen: 'lab',
        three: REVISION,
        ...state,
        nodes: explain.nodes,
        energyEv: explain.energy,
        viewWidth: viewWidth(),
        name: orbitalName(state, names),
        kind: ORBITAL_KIND,
        points: cloud.count(),
        orientation: cloud.orientation(),
        render: info(),
      });
    },
    advanceTime() {
      return hook.render_game_to_text();
    },
  });

  Object.defineProperty(window, '__game', {
    value: hook,
    writable: false,
    configurable: false,
    enumerable: false,
  });

  showShell();
}

start().catch((error) => console.error(error));

registerServiceWorker(navigator, document);
