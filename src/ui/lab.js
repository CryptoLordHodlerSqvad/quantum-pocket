import { INITIAL_STATE, orbitalName, step } from './orbital-state.js';

const KEYS = ['n', 'l', 'm'];

export function createLab({ doc, t, names, onChange }) {
  const section = doc.createElement('section');
  section.id = 'lab';
  section.hidden = true;

  const heading = doc.createElement('h2');
  heading.textContent = t('lab.title');
  const title = doc.createElement('p');
  title.id = 'lab-name';
  const explain = doc.createElement('p');
  explain.id = 'lab-explain';

  let state = INITIAL_STATE;
  const rows = KEYS.map((key) => buildRow(key));
  section.append(heading, title, ...rows.map((row) => row.element), explain);
  doc.getElementById('app').append(section);

  function buildRow(key) {
    const element = doc.createElement('div');
    element.className = 'lab-row';
    element.dataset.key = key;
    const label = doc.createElement('span');
    label.textContent = key;
    const minus = stepButton('\u2212', t('lab.decrease', { params: { name: key } }), key, -1);
    const value = doc.createElement('span');
    value.className = 'lab-value';
    const plus = stepButton('+', t('lab.increase', { params: { name: key } }), key, 1);
    element.append(label, minus, value, plus);
    return { key, element, minus, value, plus };
  }

  function stepButton(text, label, key, delta) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => change(key, delta));
    return button;
  }

  function change(key, delta) {
    state = step(state, key, delta);
    render();
    onChange({ ...state });
  }

  function render() {
    title.textContent = orbitalName(state, names);
    for (const row of rows) {
      const { key } = row;
      row.value.textContent = String(state[key]);
      row.minus.disabled = step(state, key, -1)[key] === state[key];
      row.plus.disabled = step(state, key, 1)[key] === state[key];
    }
  }

  render();

  return Object.freeze({
    open() {
      section.hidden = false;
    },
    close() {
      section.hidden = true;
    },
    state() {
      return { ...state };
    },
  });
}
