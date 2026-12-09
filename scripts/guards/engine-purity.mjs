const ENGINE_PREFIX = 'src/engine/';
const SPECIFIER_PATTERNS = [
  /\bfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]/g,
  /^\s*import\s*['"]([^'"]+)['"]/gm,
];
const FORBIDDEN_SPECIFIER = /\/(render|ui)\/|^\.\.\/(render|ui)\b|^three(\/|$)/;
const FORBIDDEN_TOKEN = /Math\.random|Date\.now|innerHTML/;

function specifiersOf(text) {
  return SPECIFIER_PATTERNS.flatMap((pattern) => [...text.matchAll(pattern)]).map((match) => ({
    specifier: match[1],
    index: match.index + match[0].length - 1 - match[1].length,
  }));
}

function importViolations({ path, text }) {
  return specifiersOf(text)
    .filter(({ specifier }) => FORBIDDEN_SPECIFIER.test(specifier))
    .map(({ specifier, index }) => {
      const line = text.slice(0, index).split('\n').length;
      return `${path}:${line}: forbidden import "${specifier}"`;
    });
}

function tokenViolations({ path, text }) {
  return text.split('\n').flatMap((line, index) => {
    const token = FORBIDDEN_TOKEN.exec(line)?.[0];
    return token ? [`${path}:${index + 1}: forbidden token "${token}"`] : [];
  });
}

function fileViolations(file) {
  return [...importViolations(file), ...tokenViolations(file)];
}

export function checkEnginePurity(files) {
  return files
    .filter(({ path }) => path.startsWith(ENGINE_PREFIX))
    .flatMap(fileViolations);
}
