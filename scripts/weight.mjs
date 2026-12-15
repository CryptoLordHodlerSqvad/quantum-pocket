import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export const WEIGHT_CAP = 1_500_000;

const SHARE_NAMES = ['vendor', 'i18n', 'data', 'modules', 'other'];

function filesUnder(dir) {
  return fs
    .readdirSync(dir, { recursive: true })
    .map((rel) => rel.split(path.sep).join('/'))
    .filter((rel) => fs.statSync(path.join(dir, rel)).isFile())
    .sort();
}

function shareOf(rel) {
  const named = `/${rel}`;
  if (rel.startsWith('vendor/')) return 'vendor';
  if (rel.endsWith('.json') && named.includes('/i18n/')) return 'i18n';
  if (rel.endsWith('.json') && named.includes('/data/')) return 'data';
  if (rel.endsWith('.js')) return 'modules';
  return 'other';
}

function emptyShares() {
  return Object.fromEntries(SHARE_NAMES.map((name) => [name, { raw: 0, gzip: 0 }]));
}

export function measureWeight(dir) {
  const shares = emptyShares();
  let raw = 0;
  let gzip = 0;
  for (const rel of filesUnder(dir)) {
    const bytes = fs.readFileSync(path.join(dir, rel));
    const packed = zlib.gzipSync(bytes).length;
    const share = shares[shareOf(rel)];
    share.raw += bytes.length;
    share.gzip += packed;
    raw += bytes.length;
    gzip += packed;
  }
  return { raw, gzip, shares };
}
