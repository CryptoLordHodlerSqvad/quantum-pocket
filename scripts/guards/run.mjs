import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkEnginePurity } from './engine-purity.mjs';
import { checkFileLength } from './file-length.mjs';
import { checkUiStrings } from './ui-strings.mjs';

const SKIPPED_DIRS = new Set([
  '.git',
  'node_modules',
  'vendor',
  'tools',
  'test-results',
  'playwright-report',
]);
const ALLOW_FILE = 'scripts/guards/strings-allow.json';

function walk(root, dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) walk(root, full, out);
    } else if (entry.isFile()) {
      out.push({
        path: path.relative(root, full).split(path.sep).join('/'),
        text: readFileSync(full, 'utf8'),
      });
    }
  }
  return out;
}

/**
 * Lists every text file under `root` with its path relative to `root`.
 * @param {string} root
 * @returns {{ path: string, text: string }[]}
 */
export function collectFiles(root) {
  const absolute = path.resolve(root);
  return walk(absolute, absolute, []);
}

function readAllowList(root) {
  return JSON.parse(readFileSync(path.join(root, ALLOW_FILE), 'utf8'));
}

/**
 * Applies every guard to the repo under `root` and returns all violations.
 * @param {string} root
 * @returns {string[]}
 */
export function runGuards(root) {
  const files = collectFiles(root);
  return [
    ...checkEnginePurity(files),
    ...checkFileLength(files),
    ...checkUiStrings(files, readAllowList(root)),
  ];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const violations = runGuards(process.argv[2] ?? process.cwd());
  for (const violation of violations) console.error(violation);
  if (violations.length > 0) process.exit(1);
  console.log('guards: ok');
}
