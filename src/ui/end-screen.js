import { element } from './view-parts.js';
import { stampNode } from './stamp.js';
import { setStyle } from './screen-style.js';
import { journeyOf } from '../state/journey.js';
import { uiFor } from './chapter-kinds.js';

function predictionText(t, chapter, prediction, lang) {
  if (prediction === null) return null;
  const { kind, choiceKey } = prediction;
  if (kind === 'unknown') return t('chapter.outcome.unknown');
  if (kind === 'number') return uiFor(chapter).markText(t, chapter, prediction.value, lang);
  const params = { choice: t(choiceKey) };
  if (kind === 'choice') return t('chapter.prediction', { params });
  return t(`chapter.outcome.${kind}`, { params });
}

function textNode(doc, tag, id, className, text) {
  const node = element(doc, tag, id, className);
  node.textContent = text;
  return node;
}

function rowNode(doc, t, chapter, row, lang) {
  const item = element(doc, 'li', null, 'end-row');
  item.dataset.chapter = row.id;
  item.append(
    textNode(doc, 'span', null, 'timeline-year', String(row.year)),
    textNode(doc, 'h3', null, 'end-row-title', t(row.titleKey)),
  );
  const prediction = predictionText(t, chapter, row.prediction, lang);
  if (prediction !== null) item.append(textNode(doc, 'p', null, 'end-row-prediction', prediction));
  item.append(textNode(doc, 'p', null, 'end-row-line', t(`${row.id}.wonder`, { depth: 'explorer' })));
  if (row.discarded > 0) {
    item.append(textNode(doc, 'p', null, 'end-row-discarded', t('end.discarded', { params: { count: row.discarded } })));
  }
  return item;
}

function chaptersList(doc, t, chapters, rows, lang) {
  const list = element(doc, 'ol', 'end-chapters');
  list.append(...rows.map((row, i) => rowNode(doc, t, chapters[i], row, lang)));
  return list;
}

function contentParts(doc, t, chapters, summary, lang) {
  const { matched, pages } = summary;
  const stamp = stampNode(doc, t('end.stamp'), 'end-stamp');
  stamp.id = 'end-stamp';
  const parts = [
    textNode(doc, 'h1', 'end-title', null, t('end.title', { params: { from: String(summary.from), to: String(summary.to) } })),
    stamp,
    textNode(doc, 'p', 'end-closing', null, t('end.closing', { params: { from: String(summary.from), to: String(summary.to) } })),
    textNode(doc, 'p', 'end-recognition', null, t('end.recognition')),
  ];
  if (matched.total > 0) {
    parts.push(textNode(doc, 'p', 'end-matched', null, t('end.matched', { params: { count: matched.count, total: matched.total } })));
  }
  parts.push(
    textNode(doc, 'p', 'end-pages', null, t('end.pages', { params: { count: pages.count, total: pages.total } })),
    textNode(doc, 'h2', 'end-summary', null, t('end.summary')),
    chaptersList(doc, t, chapters, summary.rows, lang),
  );
  return parts;
}

export function createEndScreen({ doc, t, chapters, progress, onBack }) {
  const section = element(doc, 'section', 'end');
  section.hidden = true;
  doc.getElementById('app').append(section);
  let summary = null;

  function backButton() {
    const back = element(doc, 'button', 'end-back');
    back.type = 'button';
    back.textContent = t('action.timeline');
    back.addEventListener('click', () => onBack());
    return back;
  }

  function render() {
    const lang = doc.documentElement.lang;
    section.replaceChildren(...contentParts(doc, t, chapters, summary, lang), backButton());
  }

  function open() {
    summary = journeyOf(progress(), chapters);
    render();
    setStyle(section, 'story');
    section.hidden = false;
    section.scrollTop = 0;
    const title = section.querySelector('h1');
    title.tabIndex = -1;
    title.focus();
  }

  function close() {
    section.hidden = true;
    setStyle(section, null);
  }

  function refresh() {
    if (!section.hidden) render();
  }

  function state() {
    return { style: section.dataset.style ?? null, summary };
  }

  return Object.freeze({ open, close, refresh, state });
}
