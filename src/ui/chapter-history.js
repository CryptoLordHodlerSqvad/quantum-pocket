import { element } from './chapter-views.js';
import { sourcedEntry, note } from './sourced-entry.js';
import { moreButton } from './more.js';
import { celsius } from '../chapters/ch01.js';
import { formatTimes, GUESS_DECIMALS } from './predict-axis.js';

export function radiationMark(t, chapter, value, lang) {
  return t('chapter.predictionMark', {
    params: {
      temperature: Math.round(celsius(chapter.prediction.axis.temperature)),
      value: formatTimes(lang, value, GUESS_DECIMALS),
      reference: Math.round(celsius(chapter.experiment.reference)),
    },
  });
}

export function chapterMark(t, chapter, value, lang) {
  return t(`${chapter.id}.predictionMark`, { params: { value: formatTimes(lang, value, GUESS_DECIMALS) } });
}

export function historyView({ doc, t, chapter, prediction, depth, markText }) {
  const view = element(doc, 'div');
  view.append(thenSection(doc, t, chapter, prediction, markText));
  view.append(...chapter.history.map((item) => sourcedEntry(doc, t, 'chapter-history', item)));
  view.append(openSection(doc, t, chapter, depth));
  return view;
}

function thenSection(doc, t, chapter, prediction, markText) {
  const section = element(doc, 'section', null, 'chapter-then');
  const heading = element(doc, 'h2');
  heading.textContent = t('chapter.thenTitle');
  section.append(heading);
  const choice = chapter.prediction.choices.find((c) => c.id === prediction);
  if (choice) section.append(predictionNote(doc, t, choice));
  if (typeof prediction === 'number') section.append(predictionMarkNote(doc, t, chapter, prediction, markText));
  section.append(...chapter.then.map((item) => sourcedEntry(doc, t, 'chapter-then-item', item)));
  return section;
}

function predictionNote(doc, t, choice) {
  const node = element(doc, 'p', 'chapter-your-prediction');
  node.textContent = t('chapter.prediction', { params: { choice: t(choice.key) } });
  return node;
}

function predictionMarkNote(doc, t, chapter, prediction, markText) {
  const node = element(doc, 'p', 'chapter-your-prediction');
  node.textContent = markText(t, chapter, prediction, doc.documentElement.lang);
  return node;
}

function openSection(doc, t, chapter, depth) {
  const section = element(doc, 'section', null, 'chapter-open');
  const heading = element(doc, 'h2');
  heading.textContent = t('chapter.openProblem');
  const item = sourcedEntry(doc, t, 'chapter-open-item', chapter.openProblem);
  const { key, params, source } = chapter.openProblem;
  const [body] = item.children;
  body.after(moreButton({ doc, t, paragraph: body, key, params, source, depth: depth() }));
  if (chapter.openProblem.translation) item.append(note(doc, t('chapter.translated')));
  const next = element(doc, 'h3', 'chapter-next');
  next.textContent = t(chapter.nextQuestion.key);
  const forward = element(doc, 'button', 'chapter-forward');
  forward.type = 'button';
  forward.disabled = true;
  forward.textContent = t('action.forward');
  const soon = element(doc, 'p');
  soon.textContent = t('chapter.comingSoon');
  section.append(heading, item, ...epilogueParts(doc, t, chapter, depth), next, forward, soon);
  return section;
}

function epilogueParts(doc, t, chapter, depth) {
  if (!chapter.epilogue) return [];
  const title = element(doc, 'h3', null, 'chapter-epilogue-title');
  title.textContent = t('chapter.epilogue');
  const item = sourcedEntry(doc, t, 'chapter-epilogue', chapter.epilogue);
  const { key, source } = chapter.epilogue;
  const [body] = item.children;
  body.after(moreButton({ doc, t, paragraph: body, key, source, depth: depth() }));
  return [title, item];
}
