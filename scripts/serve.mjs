import { createServer as createHttpServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PREFIX = '/quantum-pocket/';
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function send(res, status, body = '', type = 'text/plain') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

function resolveFile(root, pathname) {
  if (!pathname.startsWith(PREFIX)) return null;
  let rest;
  try {
    rest = decodeURIComponent(pathname.slice(PREFIX.length));
  } catch {
    return null;
  }
  if (rest === '' || rest.endsWith('/')) rest += 'index.html';
  const target = resolve(root, rest);
  const rel = relative(root, target);
  if (rel.startsWith('..') || isAbsolute(rel)) return 'forbidden';
  if (rel.split(sep).some((segment) => segment.startsWith('.'))) return null;
  return target;
}

async function handle(root, req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405);
    return;
  }
  const { pathname } = new URL(req.url, 'http://localhost');
  const file = resolveFile(root, pathname);
  if (file === 'forbidden') {
    send(res, 403);
    return;
  }
  if (file === null) {
    send(res, 404);
    return;
  }
  let body;
  try {
    body = await readFile(file);
  } catch {
    send(res, 404);
    return;
  }
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(req.method === 'HEAD' ? undefined : body);
}

export function createServer(root = ROOT) {
  return createHttpServer((req, res) => {
    handle(root, req, res).catch(() => send(res, 500));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] ?? 4173);
  const root = process.argv[3] ? resolve(process.argv[3]) : ROOT;
  createServer(root).listen(port, '127.0.0.1', () => {
    console.log(`serving ${root} at http://127.0.0.1:${port}${PREFIX}`);
  });
}
