export const FORMULA_AT = Object.freeze({
  explorer: 'never',
  enthusiast: 'request',
  researcher: 'always',
});

const MARKED = /(\^\([^()]*\)|_.)/su;

export function formulaShown(depth, requested) {
  const rule = FORMULA_AT[depth];
  if (rule === 'always') return true;
  if (rule === 'request') return requested === true;
  return false;
}

function pieceOf(part, index) {
  if (index % 2 === 0) return { text: part, mark: null };
  if (part.startsWith('^')) return { text: part.slice(2, -1), mark: 'sup' };
  return { text: part.slice(1), mark: 'sub' };
}

export function formulaPieces(text) {
  return text
    .split(MARKED)
    .map(pieceOf)
    .filter((piece) => piece.text !== '');
}

export function formulaOf(chapter, id) {
  return (chapter.formulas ?? []).find((entry) => entry.id === id) ?? null;
}
