import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openStore } from '../server/store.mjs';
import { createApi } from '../server/api.mjs';

/** The API on a real socket, with the Access decision handed in the way server.mjs hands it in. */
async function serve({ mayCreate = true, now } = {}) {
  const store = openStore(':memory:');
  const api = createApi({ store, now });
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const needsAccess = url.pathname === '/api/secrets' || url.pathname === '/api/status' || url.pathname === '/api/withdraw';
    if (!(await api.handle(req, res, url, { mayCreate: needsAccess && mayCreate }))) {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body, headers) => {
    const res = await fetch(base + path, {
      method,
      headers: { ...(body && { 'content-type': 'application/json' }), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return {
    call,
    store,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      store.close();
    },
  };
}

const SEALED = { blob: Buffer.from('locked bytes').toString('base64'), iv: Buffer.alloc(12, 7).toString('base64'), span: 'day' };

test('a secret is made, read once, and gone after that', async () => {
  const s = await serve();
  const made = await s.call('POST', '/api/secrets', SEALED);
  assert.equal(made.status, 201);
  assert.match(made.body.id, /^[a-f0-9]{16}$/);
  assert.ok(made.body.owner);

  const head = await s.call('GET', `/api/s/${made.body.id}`);
  assert.equal(head.body.state, 'sealed');
  assert.equal(head.body.pass, false);

  const open = await s.call('POST', `/api/s/${made.body.id}/open`);
  assert.equal(open.body.state, 'open');
  assert.equal(open.body.blob, SEALED.blob);

  const again = await s.call('POST', `/api/s/${made.body.id}/open`);
  assert.equal(again.status, 404);
  assert.deepEqual(again.body, { state: 'gone' });
  await s.close();
});

test('making one without Access is refused', async () => {
  const s = await serve({ mayCreate: false });
  assert.equal((await s.call('POST', '/api/secrets', SEALED)).status, 403);
  assert.equal((await s.call('POST', '/api/status', { items: [] })).status, 403);
  await s.close();
});

test('reading one needs no Access at all', async () => {
  const open = await serve();
  const made = await open.call('POST', '/api/secrets', SEALED);
  await open.close();

  // A fresh server where nobody may create, but the same read paths.
  const reader = await serve({ mayCreate: false });
  const head = await reader.call('GET', `/api/s/${made.body.id}`);
  // Not this server's secret, so it is gone — but the request was answered, not refused.
  assert.equal(head.status, 404);
  assert.deepEqual(head.body, { state: 'gone' });
  await reader.close();
});

test('a secret that never existed answers exactly like a spent one', async () => {
  const s = await serve();
  const made = await s.call('POST', '/api/secrets', SEALED);
  await s.call('POST', `/api/s/${made.body.id}/open`);
  const spent = await s.call('GET', `/api/s/${made.body.id}`);
  const never = await s.call('GET', `/api/s/${'0'.repeat(16)}`);
  assert.deepEqual(spent, never);
  await s.close();
});

test('the status of your own needs the owner token you were handed', async () => {
  const s = await serve();
  const made = await s.call('POST', '/api/secrets', SEALED);
  const mine = await s.call('POST', '/api/status', { items: [{ id: made.body.id, owner: made.body.owner }] });
  assert.equal(mine.body.items[0].state, 'sealed');

  const theirs = await s.call('POST', '/api/status', { items: [{ id: made.body.id, owner: 'guessed' }] });
  assert.equal(theirs.body.items[0].state, 'gone');
  await s.close();
});

test('the owner token in the database is a hash, never the token itself', async () => {
  const s = await serve();
  const made = await s.call('POST', '/api/secrets', SEALED);
  const row = s.store.status(made.body.id, made.body.owner);
  // The raw token does not open the row: only its hash does, which is what the API stores.
  assert.equal(row, undefined);
  await s.close();
});

test('a span the server does not offer is refused', async () => {
  const s = await serve();
  assert.equal((await s.call('POST', '/api/secrets', { ...SEALED, span: 'year' })).status, 400);
  assert.equal((await s.call('POST', '/api/secrets', { ...SEALED, span: 999 })).status, 400);
  await s.close();
});

test('a block without an IV, or no block at all, is refused', async () => {
  const s = await serve();
  assert.equal((await s.call('POST', '/api/secrets', { blob: SEALED.blob, span: 'day' })).status, 400);
  assert.equal((await s.call('POST', '/api/secrets', { iv: SEALED.iv, span: 'day' })).status, 400);
  await s.close();
});

test('an id that is not an id finds nothing', async () => {
  const s = await serve();
  assert.equal((await s.call('GET', '/api/s/not-an-id')).status, 404);
  assert.equal((await s.call('GET', '/api/s/../../etc/passwd')).status, 404);
  await s.close();
});

test('the passphrase flag reaches the reader, and the salt never does', async () => {
  const s = await serve();
  const made = await s.call('POST', '/api/secrets', { ...SEALED, pass: true });
  const head = await s.call('GET', `/api/s/${made.body.id}`);
  assert.equal(head.body.pass, true);
  assert.equal(head.body.salt, undefined);
  const open = await s.call('POST', `/api/s/${made.body.id}/open`);
  assert.equal(open.body.salt, undefined);
  await s.close();
});

test('the sender takes one back before anyone reads it', async () => {
  const s = await serve();
  const made = await s.call('POST', '/api/secrets', SEALED);
  assert.equal((await s.call('POST', '/api/withdraw', { id: made.body.id, owner: made.body.owner })).status, 200);
  assert.equal((await s.call('GET', `/api/s/${made.body.id}`)).status, 404);
  await s.close();
});

test('taking back what somebody opened a moment ago says it was opened', async () => {
  const s = await serve();
  const made = await s.call('POST', '/api/secrets', SEALED);
  await s.call('POST', `/api/s/${made.body.id}/open`);
  const answer = await s.call('POST', '/api/withdraw', { id: made.body.id, owner: made.body.owner });
  assert.equal(answer.body.state, 'opened');
  assert.ok(answer.body.opened > 0);
  await s.close();
});

test('taking one back is not under the prefix the edge opens to readers', async () => {
  // /api/s/* is bypassed at Cloudflare, so an owner-only route there would have no guard at all.
  const s = await serve({ mayCreate: false });
  assert.equal((await s.call('POST', '/api/withdraw', { id: '0'.repeat(16), owner: 'x' })).status, 403);
  await s.close();
});

test('behind the tunnel the limits count each caller, not the tunnel', async () => {
  const s = await serve();
  const from = (ip) => ({ 'cf-connecting-ip': ip });
  for (let i = 0; i < 60; i++) assert.equal((await s.call('POST', '/api/secrets', SEALED, from('203.0.113.1'))).status, 201);
  assert.equal((await s.call('POST', '/api/secrets', SEALED, from('203.0.113.1'))).status, 429);
  const other = await s.call('POST', '/api/secrets', SEALED, from('203.0.113.2'));
  assert.equal(other.status, 201, 'someone else still gets through');
  assert.equal((await s.call('POST', '/api/secrets', SEALED)).status, 201, 'and so does the LAN, by its socket');

  // One reader hammering the open route must not lock the others out of their secrets.
  for (let i = 0; i < 120; i++) await s.call('POST', '/api/s/0000000000000000/open', undefined, from('203.0.113.3'));
  assert.equal((await s.call('POST', '/api/s/0000000000000000/open', undefined, from('203.0.113.3'))).status, 429);
  assert.equal((await s.call('POST', `/api/s/${other.body.id}/open`, undefined, from('203.0.113.4'))).body.state, 'open');
  await s.close();
});

const A = { reader: 'a'.repeat(32) };
const B = { reader: 'b'.repeat(32) };

test('an answer that got lost: the same page may ask again for a minute, nobody else', async () => {
  let clock = Date.now();
  const s = await serve({ now: () => clock });
  const { id } = (await s.call('POST', '/api/secrets', SEALED)).body;
  const open = (body) => s.call('POST', `/api/s/${id}/open`, body);
  assert.equal((await open(A)).body.blob, SEALED.blob);
  assert.equal((await s.call('GET', `/api/s/${id}`)).body.state, 'gone');
  assert.equal((await open(B)).body.state, 'gone');
  assert.equal((await open()).body.state, 'gone');
  assert.equal((await open({ reader: 'undefined' })).body.state, 'gone');
  assert.equal((await open(A)).body.blob, SEALED.blob);
  clock += 61_000;
  assert.equal((await open(A)).body.state, 'gone');
  await s.close();
});

test('once the page has it, the last copy is gone', async () => {
  const s = await serve();
  const { id } = (await s.call('POST', '/api/secrets', SEALED)).body;
  await s.call('POST', `/api/s/${id}/open`, A);
  await s.call('POST', `/api/s/${id}/got`, B); // somebody else can't say so
  assert.equal((await s.call('POST', `/api/s/${id}/open`, A)).body.state, 'open');
  await s.call('POST', `/api/s/${id}/got`, A);
  assert.equal((await s.call('POST', `/api/s/${id}/open`, A)).body.state, 'gone');
  await s.close();
});
