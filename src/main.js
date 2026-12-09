import { REVISION } from 'three';
import { createShell } from './ui/shell.js';

const shell = createShell(document);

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
