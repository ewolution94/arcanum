import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seal, unseal, readFragment, makePassword, CannotOpen } from '../src/lib/crypto.ts';

const SECRET = 'SMTP user  deploy@ewolution.cloud\nSMTP pass  f3Qx-9m2L-pR7v-TT41';

test('a secret comes back out of its own link', async () => {
  const sealed = await seal(SECRET, null);
  const key = readFragment(sealed.fragment);
  assert.ok(key);
  assert.equal(await unseal(sealed.blob, sealed.iv, key.linkKey, key.salt, null), SECRET);
});

test('the blob the server gets looks nothing like the secret', async () => {
  const sealed = await seal(SECRET, null);
  const raw = Buffer.from(sealed.blob, 'base64').toString('latin1');
  assert.ok(!raw.includes('SMTP'));
  assert.ok(!raw.includes('deploy@ewolution.cloud'));
  // Two seals of the same text share nothing: a fresh key and IV every time.
  const again = await seal(SECRET, null);
  assert.notEqual(sealed.blob, again.blob);
  assert.notEqual(sealed.fragment, again.fragment);
});

test('with a passphrase, the link alone does not open it', async () => {
  const sealed = await seal(SECRET, 'open sesame');
  assert.equal(sealed.pass, true);
  const key = readFragment(sealed.fragment);
  assert.ok(key?.salt);
  assert.equal(await unseal(sealed.blob, sealed.iv, key.linkKey, key.salt, 'open sesame'), SECRET);
  await assert.rejects(() => unseal(sealed.blob, sealed.iv, key.linkKey, key.salt, 'wrong'), CannotOpen);
  await assert.rejects(() => unseal(sealed.blob, sealed.iv, key.linkKey, key.salt, null), CannotOpen);
});

test('the passphrase alone does not open it either', async () => {
  const sealed = await seal(SECRET, 'open sesame');
  const other = await seal('anything', null);
  const mine = readFragment(sealed.fragment);
  const theirs = readFragment(other.fragment);
  // The right passphrase with the wrong half of the key: still shut.
  await assert.rejects(() => unseal(sealed.blob, sealed.iv, theirs.linkKey, mine.salt, 'open sesame'), CannotOpen);
});

test('a link somebody has edited does not quietly give something else', async () => {
  const sealed = await seal(SECRET, null);
  const key = readFragment(sealed.fragment);
  const blob = Buffer.from(sealed.blob, 'base64');
  blob[2] ^= 0xff;
  await assert.rejects(() => unseal(blob.toString('base64'), sealed.iv, key.linkKey, key.salt, null), CannotOpen);
});

test('a fragment that is not ours is refused rather than guessed at', () => {
  assert.equal(readFragment(''), null);
  assert.equal(readFragment('#'), null);
  assert.equal(readFragment('#k=tooshort'), null);
  assert.equal(readFragment('#k=' + 'A'.repeat(43) + '.short'), null);
});

test('the generator gives a long password out of a set with no lookalikes', () => {
  const made = makePassword();
  assert.equal(made.length, 20);
  assert.doesNotMatch(made, /[lI1O0]/);
  assert.notEqual(makePassword(), makePassword());
});
