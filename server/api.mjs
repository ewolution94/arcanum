// Arcanum's API. Everything it receives is already locked: the server never sees a key, a
// passphrase, a plaintext or even the passphrase's salt (that rides in the link's fragment with the
// key), and there is nothing in a request it could read if it wanted to.
//
//   POST   /api/secrets      make one      (behind Access)
//   POST   /api/status       your own list (behind Access, and only with each secret's owner token)
//   POST /api/withdraw       take one back (behind Access, owner token)
//
// Everything a reader needs lives under /api/s/, and nothing else does: Cloudflare Access guards
// the whole host and lets that prefix through, so an owner-only route must not sit inside it.
//   GET    /api/s/<id>       sealed or gone, and whether it wants a passphrase   (open)
//   POST   /api/s/<id>/open  hand the block over and clear it                    (open)
//   POST   /api/s/<id>/got   the page has it: forget the last copy at once       (open)
//
// An answer can get lost on its way, and it's the only one there is. So a page names itself when it
// opens (`reader`, random, made for that page), and for one minute the same page may ask again. That
// copy is in memory alone, never on the disk, and goes as soon as the page says it has the block.
//
// `gone` is one answer for opened, expired and never existed, so no one can tell them apart.

import { createHash, randomBytes } from 'node:crypto';

/** 1 hour, 1 day, 7 days — and nothing longer, ever. */
export const SPANS = { hour: 3600e3, day: 86400e3, week: 7 * 86400e3 };
/** Room for a long block of environment variables, far past the 4000 characters the page allows. */
export const MAX_BLOB = 64 * 1024;
/** How long the page that opened a secret may ask for it again. */
export const AGAIN = 60e3;

const json = (res, status, body) => {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(text),
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  });
  res.end(text);
};

const readBody = (req, limit) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

const b64 = (buf) => Buffer.from(buf).toString('base64');
const unb64 = (text, max) => {
  if (typeof text !== 'string') return undefined;
  const buf = Buffer.from(text, 'base64');
  if (!buf.length || buf.length > max) return undefined;
  return buf;
};

/**
 * Requests per window, per caller. The caller is a hash of the address with a salt this process
 * made at boot: it is a key in a Map for an hour and never reaches a log, an error or the disk
 * (learnings/privacy-and-security.md).
 */
function createLimiter({ now = Date.now } = {}) {
  const salt = randomBytes(16);
  const seen = new Map();
  const who = (req) => {
    // Behind the tunnel the socket is always cloudflared; Cloudflare's header names the caller.
    const address = String(req.headers['cf-connecting-ip'] ?? req.socket?.remoteAddress ?? '').replace(/^::ffff:/, '');
    return createHash('sha256').update(salt).update(address).digest('base64');
  };
  return {
    hit(req, bucket, limit, windowMs) {
      const key = `${bucket}:${who(req)}`;
      const t = now();
      const entry = seen.get(key);
      if (!entry || entry.until <= t) {
        seen.set(key, { n: 1, until: t + windowMs });
        if (seen.size > 5000) for (const [k, v] of seen) if (v.until <= t) seen.delete(k);
        return true;
      }
      entry.n += 1;
      return entry.n <= limit;
    },
  };
}

/**
 * @param {{ store: ReturnType<import('./store.mjs').openStore>, now?: () => number,
 *           id?: () => string, token?: () => string }} options
 */
export function createApi({ store, now = Date.now, id = () => randomBytes(8).toString('hex'), token = () => randomBytes(16).toString('base64url') }) {
  const limiter = createLimiter({ now });
  /** Blocks just handed over, for the page they went to: `<id>:<reader>` → the block. */
  const lately = new Map();
  const forget = (key) => {
    const entry = lately.get(key);
    if (!entry) return;
    clearTimeout(entry.timer);
    lately.delete(key);
  };
  /** @returns {Promise<string | undefined>} the name the page gave itself; undefined from one that has none */
  async function readerOf(req) {
    const text = (await readBody(req, 256)).toString('utf8');
    try {
      const { reader } = JSON.parse(text);
      return /^[a-f0-9]{32}$/.test(reader) ? reader : undefined;
    } catch {
      return undefined;
    }
  }
  const ownerHash = (t) => createHash('sha256').update(String(t)).digest('base64');

  async function make(req, res) {
    if (!limiter.hit(req, 'make', 60, 3600e3)) return json(res, 429, { error: 'slow down' });
    let body;
    try {
      body = JSON.parse((await readBody(req, MAX_BLOB * 2)).toString('utf8'));
    } catch {
      return json(res, 400, { error: 'bad request' });
    }
    const blob = unb64(body?.blob, MAX_BLOB);
    const iv = unb64(body?.iv, 16);
    const span = SPANS[body?.span];
    if (!blob || !iv || span === undefined) return json(res, 400, { error: 'bad request' });
    // Only a hint for the reader's page: the salt itself is in the link, never here.
    const pass = body?.pass === true;
    const secret = id();
    const owner = token();
    store.put({
      id: secret,
      blob,
      iv,
      pass,
      owner: ownerHash(owner),
      expires: now() + span,
      now: now(),
    });
    return json(res, 201, { id: secret, owner, expires: now() + span });
  }

  function head(req, res, secret) {
    const row = store.head(secret, now());
    if (row.state === 'gone') return json(res, 404, { state: 'gone' });
    return json(res, 200, { state: 'sealed', pass: row.pass, expires: row.expires });
  }

  async function open(req, res, secret) {
    if (!limiter.hit(req, 'open', 120, 3600e3)) return json(res, 429, { error: 'slow down' });
    let reader;
    try {
      reader = await readerOf(req);
    } catch {
      return json(res, 400, { error: 'bad request' }); // it broke off on the way here: nothing is spent
    }
    const key = `${secret}:${reader}`;
    let row = store.take(secret, now());
    if (row && reader) {
      const timer = setTimeout(() => lately.delete(key), AGAIN);
      timer.unref?.();
      lately.set(key, { row, until: now() + AGAIN, timer });
    } else if (!row && reader) {
      const kept = lately.get(key);
      if (kept && kept.until > now()) row = kept.row;
    }
    if (!row) return json(res, 404, { state: 'gone' });
    return json(res, 200, {
      state: 'open',
      blob: b64(row.blob),
      iv: b64(row.iv),
      pass: row.pass,
    });
  }

  async function got(req, res, secret) {
    const reader = await readerOf(req).catch(() => undefined);
    if (reader) forget(`${secret}:${reader}`);
    return json(res, 200, {});
  }

  async function status(req, res) {
    let body;
    try {
      body = JSON.parse((await readBody(req, 64 * 1024)).toString('utf8'));
    } catch {
      return json(res, 400, { error: 'bad request' });
    }
    const items = Array.isArray(body?.items) ? body.items.slice(0, 200) : [];
    const out = [];
    for (const item of items) {
      if (typeof item?.id !== 'string' || typeof item?.owner !== 'string') continue;
      const row = store.status(item.id, ownerHash(item.owner), now());
      out.push(row ?? { id: item.id, state: 'gone' });
    }
    return json(res, 200, { items: out });
  }

  async function drop(req, res) {
    let body;
    try {
      body = JSON.parse((await readBody(req, 4096)).toString('utf8'));
    } catch {
      return json(res, 400, { error: 'bad request' });
    }
    if (typeof body?.owner !== 'string' || !/^[a-f0-9]{16}$/.test(body?.id ?? '')) {
      return json(res, 400, { error: 'bad request' });
    }
    const owner = ownerHash(body.owner);
    store.drop(body.id, owner);
    // Someone was faster: the sender has to hear that, not that it was taken back.
    const row = store.status(body.id, owner, now());
    return json(res, 200, row?.state === 'opened' ? row : { state: 'gone' });
  }

  /**
   * @param {import('node:http').IncomingMessage} req
   * @param {import('node:http').ServerResponse} res
   * @param {URL} url
   * @param {{ mayCreate: boolean }} access  whether this request came through Cloudflare Access
   * @returns {Promise<boolean>} true when the request was answered here
   */
  async function handle(req, res, url, access = { mayCreate: false }) {
    const { pathname } = url;
    if (!pathname.startsWith('/api/')) return false;

    const guard = () => {
      if (access.mayCreate) return false;
      json(res, 403, { error: 'not yours' });
      return true;
    };

    if (pathname === '/api/secrets' && req.method === 'POST') {
      if (guard()) return true;
      await make(req, res);
      return true;
    }
    if (pathname === '/api/status' && req.method === 'POST') {
      if (guard()) return true;
      await status(req, res);
      return true;
    }
    if (pathname === '/api/withdraw' && req.method === 'POST') {
      if (guard()) return true;
      await drop(req, res);
      return true;
    }
    const one = pathname.match(/^\/api\/s\/([a-f0-9]{16})(\/open|\/got)?$/);
    if (one) {
      const [, secret, action] = one;
      if (action && req.method === 'POST') {
        await (action === '/open' ? open : got)(req, res, secret);
        return true;
      }
      if (!action && req.method === 'GET') {
        head(req, res, secret);
        return true;
      }
    }
    json(res, 404, { error: 'no such thing' });
    return true;
  }

  return { handle };
}
