const ENGINE_PREFIX = 'src/engine/';
const IMPORT_LINE = /^\s*(import|export)\b/;
const QUOTED = /['"]([^'"]+)['"]/;
const FORBIDDEN_SPECIFIER = /\/(render|ui)\/|^\.\.\/(render|ui)\b|^three(\/|$)/;
const FORBIDDEN_TOKEN = /Math\.random|Date\.now|innerHTML/;

function lineViolations(line) {
  const specifier = IMPORT_LINE.test(line) ? QUOTED.exec(line)?.[1] : undefined;
  if (specifier !== undefined && FORBIDDEN_SPECIFIER.test(specifier)) {
    return [`forbidden import "${specifier}"`];
  }
  const token = FORBIDDEN_TOKEN.exec(line)?.[0];
  return token ? [`forbidden token "${token}"`] : [];
}

function fileViolations({ path, text }) {
  return text.split('\n').flatMap((line, index) =>
    lineViolations(line).map((reason) => `${path}:${index + 1}: ${reason}`),
  );
}

/**
 * Returns one violation string per offending line of the engine files.
 * @param {{ path: string, text: string }[]} files
 * @returns {string[]}
 */
export function checkEnginePurity(files) {
  return files
    .filter(({ path }) => path.startsWith(ENGINE_PREFIX))
    .flatMap(fileViolations);
}
