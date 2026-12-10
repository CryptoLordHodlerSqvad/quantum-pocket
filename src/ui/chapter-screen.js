import { element, button, readView, hypothesesView, predictView, natureView } from './chapter-views.js';

export function createChapterScreen({ doc, t, chapter }) {
  const section = element(doc, 'section', 'chapter');
  section.hidden = true;

  let stage = 'read';
  let hypothesis = null;
  let prediction = null;
  const tried = [];

  const header = element(doc, 'div', null, 'lab-header');
  const heading = element(doc, 'h1');
  heading.textContent = t(chapter.title.key);
  header.append(heading, button(doc, t('action.back'), () => history.back()));
  const stageBox = element(doc, 'div', 'chapter-stage');
  const mainAction = button(doc, t('action.known'), () => goTo('hypotheses'));
  mainAction.id = 'chapter-action';
  section.append(header, stageBox, mainAction);
  doc.getElementById('app').append(section);

  const context = { doc, t, chapter, tried, onTest, onPick };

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
    goTo('nature');
  }

  function render() {
    stageBox.replaceChildren(stageView());
    mainAction.hidden = stage !== 'read';
  }

  function stageView() {
    if (stage === 'read') return readView(context);
    if (stage === 'hypotheses') return hypothesesView(context);
    if (stage === 'predict') return predictView(context);
    return natureView(context);
  }

  return Object.freeze({
    open() {
      stage = 'read';
      hypothesis = null;
      prediction = null;
      render();
      section.hidden = false;
    },
    close() {
      section.hidden = true;
    },
    state() {
      return {
        chapter: chapter.id,
        stage,
        hypothesis,
        prediction,
        tried: [...tried],
        points: 0,
        total: chapter.experiment.temperatures.length,
        paused: false,
        measured: [],
        verdict: null,
      };
    },
    advance() {},
  });
}
