const CACHE_PREFIX = 'qg-quantum-pocket-';
const NETWORK_FIRST = new Set(['', 'index.html', 'manifest.webmanifest']);
const PRECACHE_ROOTS = ['./', './index.html', './manifest.webmanifest'];

export function cacheName(sha) {
  return `${CACHE_PREFIX}${sha}`;
}

export function strategyFor(path, sha) {
  if (path.startsWith(`v/${sha}/`) || path.startsWith('vendor/')) return 'cache-first';
  if (NETWORK_FIRST.has(path)) return 'network-first';
  return 'network';
}

export function staleCaches(keys, sha) {
  const current = cacheName(sha);
  return keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== current);
}

export function precacheList(files) {
  const assets = [...new Set(files)]
    .filter((file) => file.startsWith('v/') || file.startsWith('vendor/'))
    .map((file) => `./${file}`)
    .sort();
  return [...PRECACHE_ROOTS, ...assets];
}
