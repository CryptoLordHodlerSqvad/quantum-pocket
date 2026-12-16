import { listLines } from './circuit-labels.js';

const TITLE_ID = 'circuit-list-title';

function emptyNote(doc, t) {
  const note = doc.createElement('p');
  note.textContent = t('circuit.listEmpty');
  return note;
}

function stepList(doc, lines) {
  const list = doc.createElement('ol');
  for (const line of lines) {
    const item = doc.createElement('li');
    item.textContent = line;
    list.append(item);
  }
  return list;
}

export function renderCircuitList(doc, t, lang, circuit) {
  const section = doc.createElement('section');
  section.setAttribute('aria-labelledby', TITLE_ID);
  const title = doc.createElement('h2');
  title.id = TITLE_ID;
  title.textContent = t('circuit.list');
  const lines = listLines(t, lang, circuit);
  const body = lines.length === 0 ? emptyNote(doc, t) : stepList(doc, lines);
  section.append(title, body);
  return section;
}
