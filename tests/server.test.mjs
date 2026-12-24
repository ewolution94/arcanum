import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openStore } from '../server/store.mjs';

const onDisk = (folder, bytes) => readdirSync(folder).filter((f) => readFileSync(path.join(folder, f)).includes(bytes));

test('an opened block is off the disk at once, the write-ahead log too', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'arcanum-'));
  const store = openStore(path.join(folder, 'arcanum.sqlite'));
  const secret = (id, blob) => ({ id, blob: Buffer.from(blob), iv: Buffer.alloc(12, 1), pass: false, owner: 'o', expires: Date.now() + 60_000 });
  store.put(secret('a'.repeat(16), 'opened-block-of-bytes'));
  store.put(secret('b'.repeat(16), 'withdrawn-block-of-bytes'));
  assert.ok(onDisk(folder, 'opened-block-of-bytes').length);
  store.take('a'.repeat(16));
  assert.deepEqual(onDisk(folder, 'opened-block-of-bytes'), []);
  store.drop('b'.repeat(16), 'o');
  assert.deepEqual(onDisk(folder, 'withdrawn-block-of-bytes'), []);
  store.close();
  rmSync(folder, { recursive: true });
});
