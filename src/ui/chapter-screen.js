import { element, button, readView, hypothesesView, predictView } from './chapter-views.js';
import { historyView } from './chapter-history.js';
import { createRun } from './chapter-run.js';
import { createDepthPicker } from './depth-picker.js';
import { mainActionFor } from './chapter-actions.js';
import { createExplore } from './chapter-explore.js';
import { resumeStage, stepOf } from '../state/progress.js';

const STEP_TOTAL = 3;

export function createChapterScreen({ doc, t, chapter, seed, depth, chooseDepth, visible, colours, onChange }) {
  const section = element(doc, 'section', 'chapter');
  section.hidden = true;
  const picker = createDepthPicker({ doc, t, current: depth, onChoose: chooseDepth, visible, sample: { key: `${chapter.id}.depthSample` } });
  const total = chapter.experiment.temperatures.length;

  let stage = 'read';
  let hypothesis = null;
  let prediction = null;
  const tried = [];
  const explore = createExplore({ doc, t, chapter, colours, onChange });
  const run = createRun({ doc, t, chapter, seed, isVisible: () => !section.hidden, onDone: enterVerdict });

  const header = element(doc, 'header', null, 'chapter-header');
  const heading = element(doc, 'h1');
  heading.textContent = t(chapter.title.key);
  const bar = element(doc, 'div', null, 'chapter-bar');
  const stepLine = element(doc, 'p', 'chapter-step');
  bar.append(stepLine, picker.label(), button(doc, t('action.back'), () => history.back()));
  header.append(heading, bar);
  const stageBox = element(doc, 'div', 'chapter-stage');
  let onMain = () => goTo('hypotheses');
  const mainAction = button(doc, '', () => onMain());
  mainAction.id = 'chapter-action';
  section.append(header, stageBox, mainAction);
  doc.getElementById('app').append(section);

  const context = { doc, t, chapter, tried, onTest, onPick, depth, picker };
  const handlers = { toHypotheses: () => goTo('hypotheses'), togglePause, toExplore: () => goTo('explore'), toHistory: () => goTo('history'), retry };

  function goTo(next) {
    stage = next;
    render();
  }

  function onTest(id) {
    hypothesis = id;
    goTo('predict');
  }

  function onPick(id) {
    prediction = id;
    enterNature();
  }

  function chosenHypothesis() {
    return chapter.hypotheses.find((h) => h.id === hypothesis);
  }

  function ghostHypothesis() {
    const choice = chapter.prediction.choices.find((c) => c.id === prediction);
    return chapter.hypotheses.find((h) => h.id === choice?.hypothesis);
  }

  function enterNature() {
    run.start(chosenHypothesis(), ghostHypothesis());
    stage = 'nature';
    render();
  }

  function enterVerdict(verdict) {
    if (!verdict.holds) tried.push(hypothesis);
    goTo('verdict');
  }

  function togglePause() {
    run.togglePause();
    updateMain();
  }

  function retry() {
    prediction = null;
    goTo('hypotheses');
  }

  function render() {
    stageBox.replaceChildren(stageView());
    stepLine.textContent = stepText();
    updateMain();
    onChange();
  }

  function stepText() {
    const n = stepOf(stage);
    return t('chapter.stepOf', {
      params: { n, total: STEP_TOTAL, name: t(`chapter.step${n}`) },
    });
  }

  function stageView() {
    if (stage === 'read') return readView(context);
    if (stage === 'hypotheses') return hypothesesView(context);
    if (stage === 'predict') return predictView(context);
    if (stage === 'nature' || stage === 'verdict') return run.view();
    if (stage === 'explore') return explore.view();
    return historyView({ doc, t, chapter, prediction });
  }

  function updateMain() {
    const action = mainActionFor(stage, run.state(), handlers);
    mainAction.hidden = !action;
    if (action) {
      mainAction.textContent = t(action.key);
      onMain = action.handler;
    }
  }

  return Object.freeze({
    open(snapshot = null) {
      stage = snapshot ? resumeStage(snapshot.stage) : 'read';
      hypothesis = snapshot?.hypothesis ?? null;
      prediction = stage === 'explore' || stage === 'history' ? (snapshot?.prediction ?? null) : null;
      tried.splice(0, tried.length, ...(snapshot?.tried ?? []));
      run.reset();
      if (snapshot) explore.restore(snapshot);
      render();
      section.hidden = false;
    },
    snapshot() {
      return { stage, hypothesis, prediction, tried: [...tried], ...explore.snapshot() };
    },
    close() {
      picker.close();
      section.hidden = true;
    },
    refresh() {
      picker.label();
      render();
    },
    state() {
      const { points, paused, measured, verdict } = run.state();
      return {
        chapter: chapter.id,
        stage,
        hypothesis,
        prediction,
        tried: [...tried],
        points,
        total,
        paused,
        measured,
        verdict,
        explore: explore.state(),
      };
    },
    advance: run.advance,
  });
}
