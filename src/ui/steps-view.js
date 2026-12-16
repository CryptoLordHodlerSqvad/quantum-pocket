import { actNodes } from './steps-acts.js';
import { DEPTHS } from '../i18n/t.js';
import { element } from './view-parts.js';

function textNode(doc, tag, id, value, className = null) {
  const node = element(doc, tag, id, className);
  node.textContent = value;
  return node;
}

/** Returns the step sequence of one chapter: its state, its screen and its snapshot. */
export function createSteps({ doc, t, chapter, seed, depth, onTest, onStep, onDone, refresh }) {
  const steps = chapter.steps;
  let index = 0;
  const s = { phase: 'ask', bet: null, chosen: {}, used: [], result: null, assembled: false };

  function fresh() {
    s.phase = 'ask';
    s.bet = null;
    s.used = [];
    s.result = null;
    s.assembled = false;
  }

  function advance() {
    onStep(steps[index].id);
    index += 1;
    fresh();
  }

  function next() {
    advance();
    refresh();
  }

  function judged(law) {
    if (steps[index].act === 'bench' && steps[index].law === law) advance();
  }

  function view() {
    const step = steps[index];
    const params = step.params ?? {};
    const d = depth() ?? DEPTHS[0];
    const root = element(doc, 'div', 'steps');
    root.dataset.step = step.id;
    root.dataset.phase = s.phase;
    root.append(
      textNode(doc, 'p', 'step-count', t(`${chapter.id}.step.count`, {
        params: { n: index + 1, total: steps.length },
      })),
      textNode(doc, 'h2', 'step-place', t(`${chapter.id}.step.${step.id}.place`, { params })),
      textNode(doc, 'p', 'step-task', t(`${chapter.id}.step.${step.id}.task`, { depth: d, params })),
    );
    if (step.grade === 'told') {
      root.append(textNode(doc, 'p', null, t('chapter.told'), 'chapter-source step-told'));
    }
    root.append(...actNodes({
      doc,
      t,
      chapter,
      step,
      seed,
      depth: d,
      s,
      last: index === steps.length - 1,
      onChange: refresh,
      onNext: next,
      onDone: () => {
        onStep(step.id);
        onDone();
      },
      onTest,
    }));
    return root;
  }

  function state() {
    const step = steps[index];
    return { index, id: step.id, act: step.act, phase: s.phase, assembled: s.assembled };
  }

  function benchReady() {
    s.assembled = true;
  }

  function snapshot() {
    return { step: index, chosen: { ...s.chosen } };
  }

  function restore(saved) {
    index = Math.min(Math.max(Number.isInteger(saved.step) ? saved.step : 0, 0), steps.length - 1);
    s.chosen = { ...(saved.chosen ?? {}) };
    fresh();
  }

  function reset() {
    restore({});
  }

  return { view, judged, state, snapshot, restore, reset };
}
