import { element, text } from './chapter-views.js';
import { moreButton } from './more.js';
import { celsius } from '../chapters/ch01.js';
import { formatTimes } from './predict-axis.js';

export function historyView({ doc, t, chapter, prediction, depth }) {
  const view = element(doc, 'div');
  view.append(thenSection(doc, t, chapter, prediction));
  view.append(...chapter.history.map((item) => entry(doc, t, 'article', 'chapter-history', item)));
  view.append(openSection(doc, t, chapter, depth));
  return view;
}

function entry(doc, t, tag, className, item) {
  const node = element(doc, tag, null, className);
  const body = element(doc, 'p');
  body.textContent = text(t, item);
  const source = element(doc, 'p', null, 'chapter-source');
  source.textContent = t('chapter.source', { params: { source: item.source } });
  node.append(body, source);
  return node;
}

function note(doc, label) {
  const node = element(doc, 'p', null, 'chapter-note');
  node.textContent = label;
  return node;
}

function thenSection(doc, t, chapter, prediction) {
  const section = element(doc, 'section', null, 'chapter-then');
  const heading = element(doc, 'h2');
  heading.textContent = t('chapter.thenTitle');
  section.append(heading);
  const choice = chapter.prediction.choices.find((c) => c.id === prediction);
  if (choice) section.append(predictionNote(doc, t, choice));
  if (typeof prediction === 'number') section.append(predictionMarkNote(doc, t, chapter, prediction));
  section.append(...chapter.then.map((item) => entry(doc, t, 'article', 'chapter-then-item', item)));
  return section;
}

function predictionNote(doc, t, choice) {
  const node = element(doc, 'p', 'chapter-your-prediction');
  node.textContent = t('chapter.prediction', { params: { choice: t(choice.key) } });
  return node;
}

function predictionMarkNote(doc, t, chapter, prediction) {
  const node = element(doc, 'p', 'chapter-your-prediction');
  const value = formatTimes(doc.documentElement.lang, prediction, 2);
  node.textContent =
    typeof chapter.prediction.axis.wavelength === 'number'
      ? t(`${chapter.id}.predictionMark`, { params: { value } })
      : t('chapter.predictionMark', {
          params: {
            temperature: Math.round(celsius(chapter.prediction.axis.temperature)),
            value,
            reference: Math.round(celsius(chapter.experiment.reference)),
          },
        });
  return node;
}

function openSection(doc, t, chapter, depth) {
  const section = element(doc, 'section', null, 'chapter-open');
  const heading = element(doc, 'h2');
  heading.textContent = t('chapter.openProblem');
  const item = entry(doc, t, 'article', 'chapter-open-item', chapter.openProblem);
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
  section.append(heading, item, next, forward, soon);
  return section;
}
