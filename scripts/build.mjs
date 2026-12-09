import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeServiceWorker } from './build-sw.mjs';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VERSIONED = ['src', 'css', 'data', 'i18n'];
const NOT_PRELOADED = ['workers/', 'sw/'];
const ROOT_FILES = ['manifest.webmanifest'];
function jsFilesUnder(dir) {
  return fs
    .readdirSync(dir, { recursive: true })
    .map((rel) => rel.split(path.sep).join('/'))
    .filter((rel) => rel.endsWith('.js') && !NOT_PRELOADED.some((prefix) => rel.startsWith(prefix)))
    .sort();
}
export function build({ root, out, sha }) {
  if (!/^[0-9a-f]{7,40}$/.test(sha)) throw new Error(`invalid sha: ${sha}`);
  const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const marker of ['<meta charset="utf-8">', '</head>', '"./src/']) {
    if (!source.includes(marker)) throw new Error(`index.html: missing ${marker}`);
  }
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const base = `./v/${sha}`;
  for (const folder of VERSIONED.filter((name) => fs.existsSync(path.join(root, name))))
    fs.cpSync(path.join(root, folder), path.join(out, 'v', sha, folder), { recursive: true });
  fs.cpSync(path.join(root, 'vendor'), path.join(out, 'vendor'), { recursive: true });
  for (const file of ROOT_FILES)
    if (fs.existsSync(path.join(root, file))) fs.copyFileSync(path.join(root, file), path.join(out, file));
  writeServiceWorker(out, sha, root);
  const preloads = jsFilesUnder(path.join(root, 'src'))
    .map((rel) => `<link rel="modulepreload" href="${base}/src/${rel}">\n`)
    .join('');
  const html = source
    .replaceAll('"./src/', `"${base}/src/`).replaceAll('"./css/', `"${base}/css/`)
    .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta name="build" content="${sha}">`)
    .replace('</head>', `${preloads}</head>`);
  fs.writeFileSync(path.join(out, 'index.html'), html);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = path.resolve(ROOT, process.argv[2] ?? 'dist');
  const sha =
    process.env.BUILD_SHA ||
    execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  build({ root: ROOT, out, sha });
  console.log(`built ${sha} into ${out}`);
}
