const UI_PREFIXES = ['src/ui/', 'src/chapters/'];
const LITERAL = /'([^'\\]*)'|"([^"\\]*)"|`([^`\\]*)`/g;
const WORD = /^\p{L}+[,.;:!?]?$/u;
const NOT_TEXT = /[/#[>=]/;

function isUiPath(path) {
  return path.endsWith('.js') && UI_PREFIXES.some((prefix) => path.startsWith(prefix));
}

function isPlayerText(literal) {
  const words = literal.split(/\s+/).filter(Boolean).filter((word) => WORD.test(word));
  return words.length >= 3 && !NOT_TEXT.test(literal);
}

function literalsOf(line) {
  return [...line.matchAll(LITERAL)]
    .filter((match) => match[3] === undefined || !match[3].includes('${'))
    .map((match) => match[1] ?? match[2] ?? match[3]);
}

function lineViolations(line, allow) {
  return literalsOf(line).filter((literal) => isPlayerText(literal) && !allow.includes(literal));
}

function fileViolations({ path, text }, allow) {
  return text.split('\n').flatMap((line, index) =>
    lineViolations(line, allow).map(
      (literal) => `${path}:${index + 1}: player text outside i18n: ${literal}`,
    ),
  );
}

/**
 * Returns one violation string per UI or chapter literal that reads as player text and is not allowlisted.
 * @param {{ path: string, text: string }[]} files
 * @param {string[]} [allow] literals allowed verbatim
 * @returns {string[]}
 */
export function checkUiStrings(files, allow = []) {
  return files
    .filter(({ path }) => isUiPath(path))
    .flatMap((file) => fileViolations(file, allow));
}
