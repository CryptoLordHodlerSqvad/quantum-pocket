import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeServiceWorker } from './build-sw.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VERSIONED = ['src', 'css', 'data', 'i18n'];

function jsFilesUnder(dir) {
  return fs
    .readdirSync(dir, { recursive: true })
    .map((rel) => rel.split(path.sep).join('/'))
    .filter((rel) => rel.endsWith('.js') && !rel.startsWith('workers/') && !rel.startsWith('sw/'))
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
  for (const folder of VERSIONED) {
    const from = path.join(root, folder);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(out, 'v', sha, folder), { recursive: true });
  }
  fs.cpSync(path.join(root, 'vendor'), path.join(out, 'vendor'), { recursive: true });
  if (fs.existsSync(path.join(root, 'manifest.webmanifest')))
    fs.copyFileSync(path.join(root, 'manifest.webmanifest'), path.join(out, 'manifest.webmanifest'));
  writeServiceWorker(out, sha, root);
  const preloads = jsFilesUnder(path.join(root, 'src'))
    .map((rel) => `<link rel="modulepreload" href="${base}/src/${rel}">\n`)
    .join('');
  const html = source
    .replaceAll('"./src/', `"${base}/src/`)
    .replaceAll('"./css/', `"${base}/css/`)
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
