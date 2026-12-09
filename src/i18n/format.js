export function formatNumber(lang, value, options = {}) {
  return new Intl.NumberFormat(lang, options).format(value);
}

const MARK = /\*([^*]+)\*/g;

export function splitMarks(text) {
  const segments = [];
  let last = 0;
  for (const match of text.matchAll(MARK)) {
    segments.push({ text: text.slice(last, match.index), mark: false });
    segments.push({ text: match[1], mark: true });
    last = match.index + match[0].length;
  }
  segments.push({ text: text.slice(last), mark: false });
  return segments.filter((segment) => segment.text !== '');
}
