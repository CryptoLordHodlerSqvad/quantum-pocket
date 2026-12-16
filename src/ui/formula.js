import { formulaOf, formulaPieces } from '../chapters/formula-depth.js';

function pieceNode(doc, piece) {
  if (piece.mark === null) return doc.createTextNode(piece.text);
  const node = doc.createElement(piece.mark);
  node.textContent = piece.text;
  return node;
}

export function formulaNode(doc, t, chapter, id) {
  const entry = formulaOf(chapter, id);
  if (entry === null) return null;
  const visual = doc.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.append(...formulaPieces(entry.text).map((piece) => pieceNode(doc, piece)));
  const spoken = doc.createElement('span');
  spoken.className = 'visually-hidden';
  spoken.textContent = t(`${chapter.id}.formula.${id}`);
  const node = doc.createElement('p');
  node.className = 'formula';
  node.append(visual, spoken);
  return node;
}
