import { INITIAL_STATE, orbitalName, step } from './orbital-state.js';
import { energyEv, HYDROGEN, radialNodes } from '../engine/hydrogen.js';

const KEYS = ['n', 'l', 'm'];
const TURN_RAD = Math.PI / 6;
const ENERGY_DECIMALS = 1000;

export function explainValues({ n, l }) {
  return {
    nodes: radialNodes(n, l).length,
    energy: Math.round(energyEv(n, HYDROGEN) * ENERGY_DECIMALS) / ENERGY_DECIMALS,
  };
}

export function createLab({ doc, t, names, onChange, onRotate }) {
  const section = doc.createElement('section');
  section.id = 'lab';
  section.hidden = true;

  const heading = doc.createElement('h2');
  heading.textContent = t('lab.title');
  const title = doc.createElement('p');
  title.id = 'lab-name';
  const explain = doc.createElement('p');
  explain.id = 'lab-explain';
  const points = doc.createElement('p');
  points.id = 'lab-points';

  let state = INITIAL_STATE;
  const rows = KEYS.map((key) => buildRow(key));
  const turns = doc.createElement('div');
  turns.className = 'lab-turns';
  turns.append(
    actionButton('\u27F2', t('lab.rotateLeft'), () => onRotate(-TURN_RAD, 0)),
    actionButton('\u27F3', t('lab.rotateRight'), () => onRotate(TURN_RAD, 0)),
  );
  section.append(heading, title, ...rows.map((row) => row.element), turns, explain, points);
  doc.getElementById('app').append(section);

  function buildRow(key) {
    const element = doc.createElement('div');
    element.className = 'lab-row';
    element.dataset.key = key;
    const label = doc.createElement('span');
    label.textContent = key;
    const minus = actionButton('\u2212', t('lab.decrease', { params: { name: key } }), () =>
      change(key, -1),
    );
    const value = doc.createElement('span');
    value.className = 'lab-value';
    const plus = actionButton('+', t('lab.increase', { params: { name: key } }), () =>
      change(key, 1),
    );
    element.append(label, minus, value, plus);
    return { key, element, minus, value, plus };
  }

  function actionButton(text, label, onTap) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', onTap);
    return button;
  }

  function change(key, delta) {
    state = step(state, key, delta);
    render();
    onChange({ ...state });
  }

  function showPoints(count) {
    points.textContent = t('lab.points', { params: { count } });
  }

  function render() {
    title.textContent = orbitalName(state, names);
    explain.textContent = t('lab.explain', {
      depth: 'explorer',
      params: explainValues(state),
    });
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
    setPoints(count) {
      showPoints(count);
    },
    state() {
      return { ...state };
    },
  });
}
