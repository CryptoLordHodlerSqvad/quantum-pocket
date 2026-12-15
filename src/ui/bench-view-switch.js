const VIEWS = [
  { view: 'schematic', id: 'bench-switch-schematic', text: (t) => t('bench.viewSchematic') },
  { view: '3d', id: 'bench-switch-3d', text: (t) => t('bench.view3d', { params: { dims: 3 } }) },
];

/** The view a bench opens on: the only one that exists, else the last choice, else the schematic. */
export function initialView({ hasSchematic, has3d, chosen }) {
  if (!hasSchematic) return has3d ? '3d' : null;
  if (!has3d) return 'schematic';
  return chosen === '3d' ? '3d' : 'schematic';
}

/** Two-button switch between the schematic and the 3D stage; aria-pressed marks the current view. */
export function createViewSwitch({ doc, t, current, onChoose }) {
  const element = doc.createElement('div');
  element.id = 'bench-switch';
  element.className = 'bench-switch';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', t('bench.viewSwitch'));
  const buttons = VIEWS.map(({ view, id, text }) => {
    const button = doc.createElement('button');
    button.id = id;
    button.type = 'button';
    button.className = 'bench-switch-btn';
    button.dataset.view = view;
    button.textContent = text(t);
    button.addEventListener('click', () => onChoose(button.dataset.view));
    return button;
  });
  element.append(...buttons);

  function update(view) {
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(VIEWS[index].view === view));
    });
  }

  update(current);
  return { element, update };
}
