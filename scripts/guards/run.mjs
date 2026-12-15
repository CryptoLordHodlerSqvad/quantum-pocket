import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { SUPPORTED } from '../../src/i18n/lang.js';
import { checkEnginePurity } from './engine-purity.mjs';
import { checkFileLength } from './file-length.mjs';
import { checkI18n } from './i18n.mjs';
import { checkTerms } from './terms.mjs';
import { checkUiStrings } from './ui-strings.mjs';

const SKIPPED_DIRS = new Set([
  '.git',
  'node_modules',
  'vendor',
  'dist',
  'tools',
  'test-results',
  'playwright-report',
]);
const ALLOW_FILE = 'scripts/guards/strings-allow.json';
const CAPS_FILE = 'data/word-caps.json';
const FORBIDDEN_FILE = 'data/forbidden-phrases.json';
const EXEMPTIONS_FILE = 'data/forbidden-exemptions.json';
const I18N_FILE = /^i18n\/([a-z0-9-]+)\.([a-z]{2})\.json$/;

function walk(root, dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(path.relative(root, full))) walk(root, full, out);
    } else if (entry.isFile()) {
      out.push({
        path: path.relative(root, full).split(path.sep).join('/'),
        text: readFileSync(full, 'utf8'),
      });
    }
  }
  return out;
}

export function collectFiles(root) {
  const absolute = path.resolve(root);
  return walk(absolute, absolute, []);
}

function readAllowList(root) {
  return JSON.parse(readFileSync(path.join(root, ALLOW_FILE), 'utf8'));
}

function groupI18nFamilies(files) {
  const families = new Map();
  for (const file of files) {
    const match = I18N_FILE.exec(file.path);
    if (!match) continue;
    const [, family, lang] = match;
    if (!families.has(family)) families.set(family, {});
    families.get(family)[lang] = JSON.parse(file.text);
  }
  return families;
}

function readJson(root, rel) {
  return JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
}

function readExemptions(root) {
  if (!existsSync(path.join(root, EXEMPTIONS_FILE))) return [];
  return readJson(root, EXEMPTIONS_FILE).exemptions ?? [];
}

function checkI18nFamily(root, family, dictionaries) {
  const missing = SUPPORTED.filter((lang) => !Object.hasOwn(dictionaries, lang)).map(
    (lang) => `i18n/${family}.${lang}.json: missing language`,
  );
  const caps = readJson(root, CAPS_FILE);
  const forbidden = readJson(root, FORBIDDEN_FILE).concepts;
  const exemptions = readExemptions(root);
  return [...missing, ...checkI18n(family, dictionaries, { caps, forbidden, exemptions })];
}

function checkAllI18n(root, families) {
  return [...families].flatMap(([family, dictionaries]) =>
    checkI18nFamily(root, family, dictionaries),
  );
}

export function runGuards(root) {
  const files = collectFiles(root);
  const families = groupI18nFamilies(files);
  return [
    ...checkEnginePurity(files),
    ...checkFileLength(files),
    ...checkUiStrings(files, readAllowList(root)),
    ...checkAllI18n(root, families),
    ...checkTerms(families),
  ];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const violations = runGuards(process.argv[2] ?? process.cwd());
  for (const violation of violations) console.error(violation);
  if (violations.length > 0) process.exit(1);
  console.log('guards: ok');
}
