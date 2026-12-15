import { enablePressedState } from './press.js';

export function createShell(doc) {
  enablePressedState(doc);
  const canvas = doc.getElementById('scene');
  const button = doc.getElementById('main-action');

  function setMainAction(text, onTap) {
    button.textContent = text;
    button.onclick = onTap;
    button.hidden = false;
  }

  function hideMainAction() {
    button.hidden = true;
    button.onclick = null;
  }

  function state() {
    return { mainAction: button.hidden ? null : button.textContent };
  }

  return Object.freeze({ canvas, setMainAction, hideMainAction, state });
}
