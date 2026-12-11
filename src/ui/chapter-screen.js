import { element, button, readView, hypothesesView, predictView } from './chapter-views.js';
import { createChapterHeader } from './chapter-header.js';
import { historyView } from './chapter-history.js';
import { createRun } from './chapter-run.js';
import { createDepthPicker } from './depth-picker.js';
import { mainActionFor, actionBand } from './chapter-actions.js';
import { createExplore } from './chapter-explore.js';
import { createBenchView } from './chapter-bench.js';
import { resumeStage } from '../state/progress.js';
import { createNotebook } from '../game/notebook.js';
import { createNotebookView } from './notebook.js';

const SILENT = { tick() {}, twoNote() {}, chime() {}, thud() {} };

export function createChapterScreen({ doc, t, chapter, notebook: saved, seed, depth, chooseDepth, sound = SILENT, settings, visible, colours, onChange, push, stage3d }) {
  const section = element(doc, 'section', 'chapter');
  section.hidden = true;
  const onOpen = () => pushEntry({ screen: 'chapter', stage, panel: 'depth' });
  const picker = createDepthPicker({
    doc,
    t,
    current: depth,
    onChoose: chooseDepth,
    settings,
    visible,
    sample: { key: `${chapter.id}.depthSample` },
    onOpen,
    onDismiss: () => history.back(),
  });
  const total = chapter.experiment.temperatures.length;

  let stage = 'read';
  let hypothesis = null;
  let prediction = null;
  const tried = [];
  let pushed = 0;
  const explore = createExplore({ doc, t, chapter, colours, onChange, depth, sound });
  const run = createRun({ doc, t, chapter, seed, isVisible: () => !section.hidden, onDone: enterVerdict, depth, sound });
  const bench = createBenchView({ doc, t, chapter, sound, stage3d, onChange: () => { updateMain(); onChange(); } });

  const exit = () => history.go(-(pushed + 1));
  const chapterHeader = createChapterHeader({ doc, t, chapter, picker, onBack: exit });
  const notebook = createNotebook(saved);
  const notes = createNotebookView({ doc, t, chapter, notebook, onOpen: () => { pushEntry({ screen: 'chapter', stage, panel: 'notebook' }); onChange(); }, onDismiss: () => history.back() });
  chapterHeader.nav.append(notes.button);
  const stageBox = element(doc, 'div', 'chapter-stage');
  let onMain = () => goTo('hypotheses');
  const mainAction = button(doc, '', () => onMain());
  mainAction.id = 'chapter-action';
  section.append(chapterHeader.element, stageBox, actionBand(doc, mainAction), notes.live);
  doc.getElementById('app').append(section);

  const context = { doc, t, chapter, tried, onTest, onPick, depth, picker };
  const handlers = { toHypotheses: () => goTo('hypotheses'), toPredict: () => goTo('predict'), togglePause, toExplore: () => goTo('explore'), toHistory: () => goTo('history'), retry };

  function pushEntry(state) {
    push(state);
    pushed += 1;
  }

  function show(next) {
    stage = next;
    section.scrollTop = 0;
    render();
  }

  function goTo(next) {
    pushEntry({ screen: 'chapter', stage: next });
    show(next);
  }

  function onTest(id) {
    hypothesis = id;
    goTo('bench');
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
    goTo('nature');
  }

  function enterVerdict({ holds }) {
    if (!holds) tried.push(hypothesis);
    show('verdict');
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
    if (stage !== 'bench') bench.leave();
    stageBox.replaceChildren(stageView());
    chapterHeader.update(stage);
    updateMain();
    notes.sync(stage, hypothesis);
    onChange();
  }

  function stageView() {
    if (stage === 'read') return readView(context);
    if (stage === 'hypotheses') return hypothesesView(context);
    if (stage === 'bench') return bench.view();
    if (stage === 'predict') return predictView(context);
    if (stage === 'nature' || stage === 'verdict') return run.view();
    if (stage === 'explore') return explore.view();
    return historyView({ doc, t, chapter, prediction, depth });
  }

  function updateMain() {
    const action = mainActionFor(stage, run.state(), handlers, bench.ready());
    mainAction.hidden = !action;
    if (action) {
      mainAction.textContent = t(action.key);
      mainAction.disabled = Boolean(action.disabled);
      onMain = action.handler;
    }
  }

  return Object.freeze({
    open(snapshot = null) {
      stage = snapshot ? resumeStage(snapshot.stage) : 'read';
      hypothesis = snapshot?.hypothesis ?? null;
      prediction = stage === 'explore' || stage === 'history' ? (snapshot?.prediction ?? null) : null;
      pushed = 0;
      tried.splice(0, tried.length, ...(snapshot?.tried ?? []));
      run.reset();
      if (snapshot) explore.restore(snapshot);
      bench.restore(snapshot);
      if (snapshot) notes.restore(snapshot);
      render();
      section.hidden = false;
    },
    snapshot() {
      return { stage, hypothesis, prediction, tried: [...tried], ...explore.snapshot(), ...bench.snapshot() };
    },
    close() {
      picker.close();
      notes.close();
      bench.leave();
      section.hidden = true;
    },
    refresh() {
      picker.label();
      render();
    },
    navigate(state) {
      pushed = Math.max(0, pushed - 1);
      const panelOpen = !picker.panel.hidden || notes.state().open;
      if (!state.panel) {
        picker.close();
        notes.close();
      }
      if (!state.panel && panelOpen) return;
      if (stage === 'nature' || stage === 'verdict') run.reset();
      show(resumeStage(state.stage ?? 'read'));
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
        bench: bench.state(),
        notebook: notes.state(),
      };
    },
    notebook: () => notebook.data(),
    advance: run.advance, exit,
  });
}
