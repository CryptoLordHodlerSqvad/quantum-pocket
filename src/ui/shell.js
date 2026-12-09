export function createShell(doc) {
  const canvas = doc.getElementById('scene');
  const button = doc.getElementById('main-action');
  let label = null;

  function setMainAction(text, onTap) {
    label = text;
    button.textContent = text;
    button.onclick = onTap;
    button.hidden = false;
  }

  function hideMainAction() {
    label = null;
    button.hidden = true;
    button.onclick = null;
  }

  function state() {
    return { mainAction: button.hidden ? null : label };
  }

  return Object.freeze({ canvas, setMainAction, hideMainAction, state });
}
