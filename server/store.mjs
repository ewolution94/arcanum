// The secrets on disk: one SQLite file on the stack's /data volume (node:sqlite, no dependency).
//
// A row holds a locked block of bytes and nothing else about it — no key, no salt, no name, no
// recipient. The
// first open hands the block over and clears it in the same transaction, so two readers racing the
// same link can never both win. The row itself stays until its deadline with `opened` set, which is
// what the sender's own list reads (and only with the owner token the sender was handed at the
// start); the sweep removes it then.
//
// `secure_delete` overwrites what is deleted, so a cleared block does not linger in free pages.

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS secrets (
    id TEXT PRIMARY KEY,
    blob BLOB,
    iv BLOB,
    pass INTEGER NOT NULL DEFAULT 0,
    owner TEXT NOT NULL,
    expires INTEGER NOT NULL,
    created INTEGER NOT NULL,
    opened INTEGER
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS secrets_expires ON secrets (expires);
`;

/**
 * @param {string} file  the SQLite file, or ':memory:' for the tests
 */
export function openStore(file) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(
    'PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 2000; PRAGMA synchronous = NORMAL; PRAGMA secure_delete = ON;'
  );
  db.exec(SCHEMA);

  const q = {
    insert: db.prepare(
      'INSERT INTO secrets (id, blob, iv, pass, owner, expires, created) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ),
    head: db.prepare('SELECT id, pass, expires, opened, blob IS NOT NULL AS sealed FROM secrets WHERE id = ?'),
    // SQLite's RETURNING on an UPDATE gives the values after the update, which is exactly what a
    // clearing update does not want. So: read, then clear, inside one immediate transaction.
    peek: db.prepare('SELECT blob, iv, pass FROM secrets WHERE id = ? AND blob IS NOT NULL AND expires > ?'),
    clear: db.prepare('UPDATE secrets SET blob = NULL, iv = NULL, opened = ? WHERE id = ? AND blob IS NOT NULL'),
    status: db.prepare('SELECT id, expires, opened, blob IS NOT NULL AS sealed FROM secrets WHERE id = ? AND owner = ?'),
    drop: db.prepare('DELETE FROM secrets WHERE id = ? AND owner = ? AND blob IS NOT NULL'),
    sweep: db.prepare('DELETE FROM secrets WHERE expires <= ?'),
    count: db.prepare('SELECT COUNT(*) AS n FROM secrets'),
  };

  // The write-ahead log still holds a cleared block until it's written back; emptying it makes "deleted" true
  // for the disk as well. A reader in the way (busy) only puts it off to the next time.
  const wipe = () => {
    try {
      db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    } catch {}
  };

  return {
    /**
     * @param {{ id: string, blob: Uint8Array, iv: Uint8Array, pass: boolean,
     *           owner: string, expires: number, now?: number }} secret
     */
    put({ id, blob, iv, pass, owner, expires, now = Date.now() }) {
      q.insert.run(id, blob, iv, pass ? 1 : 0, owner, expires, now);
    },

    /** What the read page may know before anyone presses: sealed or gone, and whether it wants a passphrase. */
    head(id, now = Date.now()) {
      const row = q.head.get(id);
      if (!row || !row.sealed || row.expires <= now) return { state: 'gone' };
      return { state: 'sealed', pass: !!row.pass, expires: row.expires };
    },

    /**
     * Hand the block over and clear it, in one transaction. A second caller gets undefined, and so
     * does a caller past the deadline — the same answer, so neither can be told from the other.
     */
    take(id, now = Date.now()) {
      let taken;
      db.exec('BEGIN IMMEDIATE');
      try {
        const row = q.peek.get(id, now);
        // Only the caller whose update actually clears the row has taken it.
        if (!row || q.clear.run(now, id).changes !== 1) {
          db.exec('COMMIT');
          return undefined;
        }
        db.exec('COMMIT');
        taken = { blob: row.blob, iv: row.iv, pass: !!row.pass };
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      wipe();
      return taken;
    },

    /** For the sender's own list: only with the owner token handed out when the secret was made. */
    status(id, owner, now = Date.now()) {
      const row = q.status.get(id, owner);
      if (!row) return undefined;
      if (row.opened) return { id, state: 'opened', opened: row.opened };
      if (row.expires <= now) return { id, state: 'expired', expires: row.expires };
      return { id, state: 'sealed', expires: row.expires };
    },

    /** The sender taking a secret back before anyone opens it; an opened one stays, to say so. */
    drop(id, owner) {
      const dropped = q.drop.run(id, owner).changes > 0;
      if (dropped) wipe();
      return dropped;
    },

    /** Everything past its deadline, opened or not. */
    sweep(now = Date.now()) {
      const { changes } = q.sweep.run(now);
      if (changes) wipe();
      return changes;
    },

    count() {
      return q.count.get().n;
    },

    close() {
      db.close();
    },
  };
}
