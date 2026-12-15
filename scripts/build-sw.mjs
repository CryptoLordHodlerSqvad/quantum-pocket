import fs from 'node:fs';
import path from 'node:path';
import { precacheList } from '../src/sw/logic.js';

function filesUnder(dir) {
  return fs
    .readdirSync(dir, { recursive: true })
    .map((rel) => rel.split(path.sep).join('/'))
    .filter((rel) => fs.statSync(path.join(dir, rel)).isFile())
    .sort();
}

function readSource(root, rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

export function writeServiceWorker(out, sha, root) {
  const head = `const BUILD = "${sha}";\nconst PRECACHE = ${JSON.stringify(precacheList(filesUnder(out)))};\n`;
  const logic = readSource(root, 'src/sw/logic.js').replace(/^export /gm, '');
  fs.writeFileSync(path.join(out, 'sw.js'), head + logic + readSource(root, 'src/sw/handlers.js'));
}
