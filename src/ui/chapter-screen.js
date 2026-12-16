import { element, button, readView, hypothesesView, predictView, hypothesisOf, ghostOf, restoredPrediction } from './chapter-views.js';
import { createChapterHeader } from './chapter-header.js';
import { historyView } from './chapter-history.js';
import { uiFor } from './chapter-kinds.js';
import { createChapterPicker } from './chapter-picker.js';
import { mainActionFor, actionBand } from './chapter-actions.js';
import { createBenchView } from './chapter-bench.js';
import { isFinished, resumeStage } from '../state/progress.js';
import { createNotebook } from '../game/notebook.js';
import { createNotebookView } from './notebook.js';
import { createAid } from './aid-view.js';
import { screenState } from './chapter-state.js';
import { createChapterIdle } from './chapter-idle.js';
import { createDetails } from './details/details.js';
import { createSteps } from './steps-view.js';
import { setStyle, stageStyle } from './screen-style.js';

const SILENT = { tick() {}, twoNote() {}, chime() {}, thud() {}, stamp() {} };
export function createChapterScreen({ doc, t, chapter, notebook: saved, seed, depth, chooseDepth, sound = SILENT, settings, visible, colours, onChange, push, replace, stage3d, names, forward = { kind: 'coming' }, onForward, onJourney = null, known }) {
  const { createRun, createExplore, createPredict, markText } = uiFor(chapter);
  const section = element(doc, 'section', 'chapter');
  section.hidden = true;
  const onOpen = () => pushEntry({ screen: 'chapter', stage, panel: 'depth' });
  const picker = createChapterPicker({ doc, t, chapter, depth, chooseDepth, settings, visible, onOpen });

  let stage = 'read';
  let hypothesis = null;
  let prediction = null;
  let finished = false;
  const tried = [];
  let pushed = 0;
  let restarting = false;
  const explore = createExplore({ doc, t, chapter, colours, onChange, depth, sound, stage3d, visible, names, seed });
  const run = createRun({ doc, t, chapter, visible, seed, isVisible: () => !section.hidden, onDone: enterVerdict, depth, sound });
  const bench = createBenchView({ doc, t, chapter, sound, stage3d, settings, depth, onChange: () => { updateMain(); onChange(); } });

  const exit = () => history.go(-(pushed + 1));
  const chapterHeader = createChapterHeader({ doc, t, chapter, picker, onBack: exit });
  const notebook = createNotebook(saved);
  const notes = createNotebookView({ doc, t, chapter, depth, notebook, onOpen: () => { pushEntry({ screen: 'chapter', stage, panel: 'notebook' }); onChange(); }, onDismiss: () => history.back() });
  chapterHeader.nav.append(notes.button);
  const stageBox = element(doc, 'div', 'chapter-stage');
  let onMain = () => goTo('hypotheses');
  const mainAction = button(doc, '', () => onMain());
  mainAction.id = 'chapter-action';
  section.append(chapterHeader.element, stageBox, actionBand(doc, mainAction), notes.live);
  doc.getElementById('app').append(section);

  const aid = createAid({ doc, t, chapter, tried, seed, refresh: render });
  const steps = chapter.steps ? createSteps({ doc, t, chapter, seed, depth, onTest, onStep: (id) => notes.sync('step', id), onDone: () => goTo('explore'), refresh: render }) : null;
  const idle = createChapterIdle({ doc, section, bench, aid, paused: () => !picker.panel.hidden || notes.state().open });
  const details = createDetails({ doc, sound, win: doc.defaultView });
  const context = { doc, t, chapter, tried, onTest, onPick, depth, picker, aid, details, createPredict, onSkip: () => goTo('hypotheses'), onStory: () => goTo('read'), known };
  const handlers = { toHypotheses: () => goTo('hypotheses'), toSteps: () => { if (!bench.answerUnsuitable()) { steps.benchReady(); goTo('hypotheses'); } }, toPredict: () => bench.answerUnsuitable() || (prediction === null ? goTo('predict') : enterNature()), togglePause, toExplore: () => goTo('explore'), toHistory: () => goTo('history'), retry, replay, toForward: forward.kind === 'open' ? () => onForward(forward.id) : null, toJourney: onJourney, toTimeline: forward.kind === 'open' ? null : exit };

  function pushEntry(state) { push(state); pushed += 1; }

  function show(next) {
    if (next === 'history') finished = true;
    stage = next;
    section.scrollTop = 0;
    render();
  }

  function goTo(next) {
    pushEntry({ screen: 'chapter', stage: next });
    show(next);
  }

  function onTest(id) { hypothesis = id; goTo('bench'); }

  function onPick(id) { prediction = id; enterNature(); }

  function enterNature() {
    run.start(hypothesisOf(chapter, hypothesis), ghostOf(chapter, prediction, tried.length > 0));
    goTo('nature');
  }

  function enterVerdict({ holds }) {
    if (!holds) tried.push(hypothesis);
    steps?.judged(hypothesis);
    show('verdict');
  }

  function togglePause() { run.togglePause(); updateMain(); }

  function retry() {
    goTo('hypotheses');
  }

  function replay() {
    hypothesis = null;
    prediction = null;
    tried.length = 0;
    run.reset();
    aid.reset();
    steps?.reset();
    bench.restore(null);
    restarting = true;
    if (pushed > 0) history.go(-pushed); else restart();
  }

  function restart() { restarting = false; pushed = 0; replace({ screen: 'chapter', stage: 'read' }); show('read'); }

  function render() {
    setStyle(section, stageStyle(stage));
    if (stage !== 'bench') bench.leave();
    if (stage !== 'explore') explore.leave();
    idle.enter(stage);
    stageBox.replaceChildren(stageView());
    chapterHeader.update(stage, tried);
    updateMain();
    notes.sync(stage, hypothesis);
    onChange();
  }

  function stageView() {
    if (stage === 'read') return readView(context);
    if (stage === 'hypotheses') return steps ? steps.view() : hypothesesView(context);
    if (stage === 'bench') return bench.view();
    if (stage === 'predict') return predictView(context);
    if (stage === 'nature' || stage === 'verdict') return run.view();
    if (stage === 'explore') return explore.view();
    return historyView({ doc, t, chapter, prediction, depth, markText, forward, onReplay: replay });
  }

  function updateMain() {
    const action = mainActionFor(stage, run.state(), handlers, bench.ready(), depth() === null ? 'explorer' : null, Boolean(steps));
    mainAction.hidden = !action;
    if (action) {
      mainAction.textContent = t(action.key, { params: action.depth ? { depth: t(`depth.${action.depth}`) } : {} });
      mainAction.disabled = Boolean(action.disabled);
      onMain = action.handler;
    }
  }

  return Object.freeze({
    open(snapshot = null) {
      prediction = restoredPrediction(chapter, snapshot?.prediction ?? null);
      stage = snapshot ? resumeStage(snapshot.stage, prediction !== null) : 'read';
      finished = snapshot !== null && isFinished(snapshot);
      hypothesis = snapshot?.hypothesis ?? null;
      pushed = 0;
      restarting = false;
      tried.splice(0, tried.length, ...(snapshot?.tried ?? []));
      steps?.restore(snapshot ?? {});
      for (const part of [aid, run, details]) part.reset();
      if (snapshot) explore.restore(snapshot);
      bench.restore(snapshot);
      if (snapshot) notes.restore(snapshot);
      render();
      section.hidden = false;
    },
    snapshot() {
      return { stage, hypothesis, prediction, tried: [...tried], finished, ...explore.snapshot(), ...bench.snapshot(), ...steps?.snapshot() };
    },
    close() {
      picker.close();
      notes.close();
      bench.leave();
      explore.leave();
      idle.enter(null);
      section.hidden = true;
    },
    refresh() {
      picker.label();
      render();
    },
    navigate(state) {
      if (restarting) return restart();
      pushed = Math.max(0, pushed - 1);
      const panelOpen = !picker.panel.hidden || notes.state().open;
      if (!state.panel) {
        picker.close();
        notes.close();
      }
      if (!state.panel && panelOpen) return;
      if (stage === 'nature' || stage === 'verdict') run.reset();
      show(resumeStage(state.stage ?? 'read', prediction !== null && stage !== 'nature'));
    },
    state() {
      return screenState({ chapter, stage, hypothesis, prediction, tried, run, explore, bench, aid, notes, idle, steps });
    },
    notebook: () => notebook.data(),
    advance(ms) {
      run.advance(ms);
      idle.advance(ms);
    },
    exit,
  });
}
