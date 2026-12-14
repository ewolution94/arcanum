/* Your own links, kept in this browser and nowhere else.
 *
 * What is stored: the secret's id, the owner token the server handed back (which is what lets this
 * device ask after its state, and nothing else), the name you typed, when it was sealed and when it
 * dies. Never the key, and never the link — the key is in the link, and we only ever held it for the
 * moment it took to show you.
 */

import { status, withdraw } from './api.ts';

export type Entry = {
  id: string;
  owner: string;
  name: string;
  created: number;
  expires: number;
  state: 'sealed' | 'opened' | 'expired' | 'gone';
  opened?: number;
};

const STORE = 'arcanum:mine';
const LIMIT = 200;

function load(): Entry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((e) => typeof e?.id === 'string' && typeof e?.owner === 'string');
  } catch {
    return [];
  }
}

class Mine {
  entries = $state<Entry[]>(load());
  /** Unopened and not yet expired: what the header's count shows. */
  waiting = $derived(this.entries.filter((e) => e.state === 'sealed').length);

  #save() {
    try {
      localStorage.setItem(STORE, JSON.stringify(this.entries.slice(0, LIMIT)));
    } catch {}
  }

  add(entry: Omit<Entry, 'state'>) {
    this.entries = [{ ...entry, state: 'sealed' as const }, ...this.entries].slice(0, LIMIT);
    this.#save();
  }

  forget(id: string) {
    this.entries = this.entries.filter((e) => e.id !== id);
    this.#save();
  }

  async takeBack(id: string) {
    const entry = this.entries.find((e) => e.id === id);
    if (!entry) return;
    await withdraw(id, entry.owner);
    this.forget(id);
  }

  /** Ask the server what became of each one. Only this device can: it holds the owner tokens. */
  async refresh() {
    const asked = this.entries.map(({ id, owner }) => ({ id, owner }));
    if (!asked.length) return;
    const rows = await status(asked);
    const by = new Map(rows.map((r) => [r.id, r]));
    this.entries = this.entries.map((entry) => {
      const row = by.get(entry.id);
      if (!row) return entry;
      if (row.state === 'opened') return { ...entry, state: 'opened', opened: row.opened };
      if (row.state === 'expired') return { ...entry, state: 'expired' };
      if (row.state === 'gone') return { ...entry, state: 'gone' };
      return { ...entry, state: 'sealed', expires: row.expires };
    });
    this.#save();
  }
}

export const mine = new Mine();
