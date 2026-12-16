import { DEPTHS } from '../i18n/t.js';
import { formulaShown } from '../chapters/formula-depth.js';
import { element } from './chapter-views.js';
import { formulaNode } from './formula.js';
import { moreButton } from './more.js';

function line(doc, className, text) {
  const node = element(doc, 'p', null, className);
  node.textContent = text;
  return node;
}

function symbolList(doc, t, chapter, symbols) {
  const list = element(doc, 'dl');
  for (const { symbol, id } of symbols) {
    const term = element(doc, 'dt');
    term.textContent = symbol;
    const definition = element(doc, 'dd');
    definition.textContent = t(`${chapter.id}.card.symbol.${id}`);
    list.append(term, definition);
  }
  return list;
}

function formulaBlock(doc, t, chapter) {
  const block = element(doc, 'div', null, 'notebook-card-formula');
  block.append(
    formulaNode(doc, t, chapter, chapter.card.formula),
    line(doc, null, t('notebook.card.symbols')),
    symbolList(doc, t, chapter, chapter.card.symbols),
  );
  return block;
}

function sourceLine(doc, t, { authors, journal, volume, pages, year }) {
  const params = { authors, journal, volume, pages, year: String(year) };
  return line(doc, 'chapter-source', t('notebook.card.source', { params }));
}

const SOURCE_FIELDS = ['authors', 'journal', 'volume', 'pages', 'year'];

function samePaper(a, b) {
  return SOURCE_FIELDS.every((field) => a[field] === b[field]);
}

export function formulaCard({ doc, t, chapter, depth }) {
  const key = `${chapter.id}.card.idea`;
  const idea = line(doc, 'notebook-card-idea', t(key, { depth: depth ?? DEPTHS[0] }));
  const block = formulaBlock(doc, t, chapter);
  const tested = line(doc, 'notebook-card-tested', t('notebook.card.tested', {
    params: { experiment: t(`${chapter.id}.card.experiment`) },
  }));
  const card = element(doc, 'article', null, 'notebook-card');
  const title = element(doc, 'h3');
  title.textContent = t('notebook.card.title');
  const inCard = formulaShown(depth, false);
  card.append(title, idea);
  if (inCard) card.append(block);
  card.append(tested, sourceLine(doc, t, chapter.card.experiment));
  if (!samePaper(chapter.card.experiment, chapter.card.source)) card.append(sourceLine(doc, t, chapter.card.source));
  if (!inCard && formulaShown(depth, true)) {
    card.append(moreButton({ doc, t, paragraph: idea, key, depth, formula: block }));
  }
  return card;
}
