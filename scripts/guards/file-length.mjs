const CHECKED = /\.(js|mjs|css|sh)$/;
const SKIPPED_PREFIX = 'vendor/';
const SKIPPED_PATH = 'sw.js';

function lineCount(text) {
  const lines = text.split('\n');
  return text.endsWith('\n') ? lines.length - 1 : lines.length;
}

function fileViolations({ path, text }, max) {
  const count = lineCount(text);
  return count > max ? [`${path}: ${count} lines > ${max}`] : [];
}

function isChecked(path) {
  return CHECKED.test(path) && !path.startsWith(SKIPPED_PREFIX) && path !== SKIPPED_PATH;
}

/**
 * Returns one violation string per code file longer than `max` lines.
 * @param {{ path: string, text: string }[]} files
 * @param {number} [max]
 * @returns {string[]}
 */
export function checkFileLength(files, max = 200) {
  return files
    .filter(({ path }) => isChecked(path))
    .flatMap((file) => fileViolations(file, max));
}
