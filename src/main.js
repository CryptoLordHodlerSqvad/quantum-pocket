import { REVISION } from 'three';
import { createShell } from './ui/shell.js';
import { trackButtonHeight } from './ui/button-reserve.js';
import { registerServiceWorker } from './sw/register.js';

const shell = createShell(document);
trackButtonHeight(document.getElementById('main-action'), document.documentElement, ResizeObserver);

const hook = Object.freeze({
  render_game_to_text() {
    return JSON.stringify({ screen: 'shell', three: REVISION, ...shell.state() });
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

registerServiceWorker(navigator, document);
