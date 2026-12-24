import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '../server/store.mjs';

const bytes = (n, fill = 1) => new Uint8Array(n).fill(fill);

const make = (store, over = {}) => {
  const secret = {
    id: 'a'.repeat(16),
    blob: bytes(32),
    iv: bytes(12),
    pass: false,
    owner: 'owner-hash',
    expires: Date.now() + 3600e3,
    ...over,
  };
  store.put(secret);
  return secret;
};

test('a sealed secret reports itself sealed, without giving anything away', () => {
  const store = openStore(':memory:');
  const secret = make(store, { pass: true });
  const head = store.head(secret.id);
  assert.equal(head.state, 'sealed');
  assert.equal(head.pass, true);
  // The head is for the reader's page: it must never carry the block or anything derived from it.
  assert.ok(!('blob' in head) && !('salt' in head));
  store.close();
});

test('the first open hands the block over; the second finds nothing', () => {
  const store = openStore(':memory:');
  const secret = make(store);
  const first = store.take(secret.id);
  assert.ok(first);
  assert.deepEqual(new Uint8Array(first.blob), secret.blob);
  assert.equal(store.take(secret.id), undefined);
  // And from then on the read page says the same thing it says to a late reader.
  assert.equal(store.head(secret.id).state, 'gone');
  store.close();
});

test('an expired secret is gone, and opening it is refused', () => {
  const store = openStore(':memory:');
  const secret = make(store, { expires: Date.now() - 1 });
  assert.equal(store.head(secret.id).state, 'gone');
  assert.equal(store.take(secret.id), undefined);
  store.close();
});

test('opened and expired look the same to a reader', () => {
  const store = openStore(':memory:');
  const opened = make(store, { id: 'b'.repeat(16) });
  const expired = make(store, { id: 'c'.repeat(16), expires: Date.now() - 1 });
  store.take(opened.id);
  assert.deepEqual(store.head(opened.id), store.head(expired.id));
  store.close();
});

test('the sender sees what became of it — but only with the owner token', () => {
  const store = openStore(':memory:');
  const secret = make(store);
  assert.equal(store.status(secret.id, 'owner-hash').state, 'sealed');
  assert.equal(store.status(secret.id, 'someone-else'), undefined);

  store.take(secret.id);
  const after = store.status(secret.id, 'owner-hash');
  assert.equal(after.state, 'opened');
  assert.ok(after.opened > 0);
  store.close();
});

test('an unopened secret that runs out says so to its sender', () => {
  const store = openStore(':memory:');
  const secret = make(store, { expires: Date.now() - 1 });
  assert.equal(store.status(secret.id, 'owner-hash').state, 'expired');
  store.close();
});

test('the sender can take one back, and nobody else can', () => {
  const store = openStore(':memory:');
  const secret = make(store);
  assert.equal(store.drop(secret.id, 'someone-else'), false);
  assert.equal(store.drop(secret.id, 'owner-hash'), true);
  assert.equal(store.head(secret.id).state, 'gone');
  store.close();
});

test('one that was opened first cannot be taken back, and still says it was opened', () => {
  const store = openStore(':memory:');
  const secret = make(store);
  store.take(secret.id);
  assert.equal(store.drop(secret.id, 'owner-hash'), false);
  assert.equal(store.status(secret.id, 'owner-hash').state, 'opened');
  store.close();
});

test('the sweep clears everything past its deadline, opened or not', () => {
  const store = openStore(':memory:');
  make(store, { id: 'd'.repeat(16), expires: Date.now() - 1 });
  make(store, { id: 'e'.repeat(16), expires: Date.now() - 1 });
  make(store, { id: 'f'.repeat(16) });
  assert.equal(store.sweep(), 2);
  assert.equal(store.count(), 1);
  store.close();
});

test('the row keeps no salt: a passphrase leaves nothing here', () => {
  const store = openStore(':memory:');
  const secret = make(store, { pass: true });
  const taken = store.take(secret.id);
  assert.ok(taken);
  assert.equal(taken.pass, true);
  assert.ok(!('salt' in taken) || taken.salt == null);
  store.close();
});
