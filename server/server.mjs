// Production server: the built page from ../dist, the secrets API (api.mjs) on a SQLite file
// (store.mjs), the Cloudflare Access check over the create side (access.mjs), and a sweep that
// clears everything past its deadline. No dependencies.
//
//   PORT=8080 HOST=0.0.0.0 ARCANUM_DATA=./data node server/server.mjs
//
// The environment variables are in the README. Without ACCESS_TEAM and ACCESS_AUD the create side
// answers 503 rather than opening itself to everyone — that combination is for local work only,
// where ARCANUM_OPEN=1 turns it into an open door on purpose.

import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { openStore } from './store.mjs';
import { createApi } from './api.mjs';
import { createAccess } from './access.mjs';

const portFlag = process.argv.indexOf('--port');
const PORT = Number(portFlag > -1 ? process.argv[portFlag + 1] : (process.env.PORT ?? 8080));
const HOST = process.env.HOST ?? '0.0.0.0';
const DIST = path.resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const DATA = path.resolve(process.env.ARCANUM_DATA ?? fileURLToPath(new URL('../data', import.meta.url)));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.txt']);

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'strict-transport-security': 'max-age=31536000',
  // A secret's key lives in the fragment, which never leaves the browser anyway; no referrer keeps
  // the id out of other people's logs too.
  'referrer-policy': 'no-referrer',
  'cross-origin-opener-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'content-security-policy': [
    "default-src 'self'",
    "script-src 'self'",
    // Svelte sets style="" attributes; the shared elements use constructable stylesheets.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    // Nothing leaves this origin. Arcanum talks to no one.
    "connect-src 'self'",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; '),
};

const store = openStore(path.join(DATA, 'arcanum.sqlite'));
const api = createApi({ store });
const access = createAccess({ team: process.env.ACCESS_TEAM, aud: process.env.ACCESS_AUD });
// Only ever true on a laptop: the live app always has Access in front of it.
const OPEN = process.env.ARCANUM_OPEN === '1';
const compressed = new Map();

// The pages the app draws; everything else under /s/ is a secret's id.
const PAGES = new Set(['/', '/how', '/mine']);
const isSecretPage = (p) => /^\/s\/[a-f0-9]{16}$/.test(p);

/** Whoever asks may create, if Access signed them in (or this is a laptop with ARCANUM_OPEN=1). */
async function mayCreate(req) {
  if (OPEN) return true;
  if (!access) return false;
  return Boolean(await access.check(req));
}

async function sendFile(req, res, file, headers = {}, status = 200) {
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return false;
  const ext = path.extname(file);
  const etag = `W/"${info.size}-${Number(info.mtimeMs).toString(36)}"`;
  const base = {
    ...SECURITY_HEADERS,
    ...headers,
    'content-type': MIME[ext] ?? 'application/octet-stream',
    etag,
  };
  if (status === 200 && req.headers['if-none-match'] === etag) {
    res.writeHead(304, base);
    res.end();
    return true;
  }
  const gzip = COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
  if (gzip) {
    let body = compressed.get(file);
    if (!body || body.etag !== etag) {
      const chunks = [];
      await new Promise((resolve, reject) => {
        createReadStream(file)
          .on('data', (c) => chunks.push(c))
          .on('end', resolve)
          .on('error', reject);
      });
      body = { etag, data: zlib.gzipSync(Buffer.concat(chunks), { level: 7 }) };
      compressed.set(file, body);
    }
    res.writeHead(status, { ...base, 'content-encoding': 'gzip', 'content-length': body.data.length, vary: 'accept-encoding' });
    res.end(req.method === 'HEAD' ? undefined : body.data);
    return true;
  }
  res.writeHead(status, { ...base, 'content-length': info.size });
  if (req.method === 'HEAD') return res.end(), true;
  createReadStream(file).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const { pathname } = url;

    if (pathname === '/healthz') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ ok: true, secrets: store.count() }));
    }

    if (pathname.startsWith('/api/')) {
      const needsAccess = pathname === '/api/secrets' || pathname === '/api/status' || pathname === '/api/withdraw';
      if (needsAccess && !access && !OPEN) {
        res.writeHead(503, { 'content-type': 'application/json', 'cache-control': 'no-store' });
        return res.end(JSON.stringify({ error: 'the create side is not configured' }));
      }
      return void (await api.handle(req, res, url, { mayCreate: needsAccess ? await mayCreate(req) : false }));
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, SECURITY_HEADERS);
      return res.end();
    }

    // The app's own pages: always the built index, never cached, since a secret page must not sit
    // in a shared cache with its id in the URL.
    if (PAGES.has(pathname) || isSecretPage(pathname)) {
      const ok = await sendFile(req, res, path.join(DIST, 'index.html'), { 'cache-control': 'no-store' });
      if (ok) return;
    }

    let name;
    try {
      name = decodeURIComponent(pathname);
    } catch {
      name = '/'; // a stray %: nothing of ours
    }
    const asked = path.normalize(path.join(DIST, name));
    if (asked.startsWith(DIST)) {
      const hashed = pathname.startsWith('/assets/'); // Vite puts the content's hash in every name there
      const ok = await sendFile(req, res, asked, {
        'cache-control': hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      });
      if (ok) return;
    }

    // An old version's file is missing, not a page: never the index under a script's name.
    if (pathname.startsWith('/assets/')) {
      res.writeHead(404, { ...SECURITY_HEADERS, 'cache-control': 'no-store' });
      return res.end();
    }

    // Anything else is the app's own 404 page, drawn by the client.
    const ok = await sendFile(req, res, path.join(DIST, 'index.html'), { 'cache-control': 'no-store' }, 404);
    if (!ok) {
      res.writeHead(404, SECURITY_HEADERS);
      res.end();
    }
  } catch {
    if (!res.headersSent) res.writeHead(500, SECURITY_HEADERS);
    res.end();
  }
});

// Everything past its deadline goes, opened or not: every ten minutes, and once at boot.
const sweep = () => store.sweep();
sweep();
setInterval(sweep, 600e3).unref?.();

server.listen(PORT, HOST, () => {
  const where = access ? 'Cloudflare Access' : OPEN ? 'nobody (ARCANUM_OPEN=1)' : 'nothing — the create side answers 503';
  console.log(`arcanum on http://${HOST}:${PORT} · data ${DATA} · create side guarded by ${where}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      store.close();
      process.exit(0);
    });
  });
}
