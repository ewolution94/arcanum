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

const STATES = ['sealed', 'opened', 'expired', 'gone'];

/** What's stored, read with care: each secret once, and only what the page can show. */
function load(): Entry[] {
  let raw: unknown;
  try {
    raw = JSON.parse(localStorage.getItem(STORE) ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const time = (n: unknown) => (typeof n === 'number' && Math.abs(n) <= 8.64e15 ? n : 0);
  return raw.flatMap((e): Entry[] => {
    if (typeof e?.id !== 'string' || typeof e.owner !== 'string' || seen.has(e.id)) return [];
    seen.add(e.id);
    return [
      {
        id: e.id,
        owner: e.owner,
        name: typeof e.name === 'string' ? e.name : '',
        created: time(e.created),
        expires: time(e.expires),
        state: STATES.includes(e.state) ? e.state : 'sealed',
        ...(time(e.opened) && { opened: e.opened }),
      },
    ];
  });
}

class Mine {
  entries = $state<Entry[]>(load());
  /** Unopened and not yet expired: what the header's count shows. */
  waiting = $derived(this.entries.filter((e) => e.state === 'sealed').length);
  /** False once this browser refused to keep the list: then the one in memory is all there is. */
  #keeps = true;

  constructor() {
    addEventListener('storage', (e) => {
      if (e.key === STORE || e.key === null) this.entries = load();
    });
  }

  /** A change goes on top of what's stored, which another tab may have added to since. */
  #change(change: (entries: Entry[]) => Entry[]) {
    this.entries = change(this.#keeps ? load() : this.entries).slice(0, LIMIT);
    try {
      localStorage.setItem(STORE, JSON.stringify(this.entries));
      this.#keeps = true;
    } catch {
      this.#keeps = false;
    }
  }

  add(entry: Omit<Entry, 'state'>) {
    this.#change((entries) => [{ ...entry, state: 'sealed' as const }, ...entries.filter((e) => e.id !== entry.id)]);
  }

  forget(id: string) {
    this.#change((entries) => entries.filter((e) => e.id !== id));
  }

  /** Off the list only once the server has let go of it; opened in the meantime, it stays and says so. */
  async takeBack(id: string) {
    const entry = this.entries.find((e) => e.id === id);
    if (!entry) return;
    const row = await withdraw(id, entry.owner);
    if (row.state === 'gone') return this.forget(id);
    this.#change((entries) => entries.map((e) => (e.id === id ? { ...e, state: 'opened', opened: row.opened } : e)));
  }

  /** Ask the server what became of each one. Only this device can: it holds the owner tokens. */
  async refresh() {
    const asked = this.entries.map(({ id, owner }) => ({ id, owner }));
    if (!asked.length) return;
    const by = new Map((await status(asked)).map((r) => [r.id, r]));
    this.#change((entries) =>
      entries.map((entry) => {
        const row = by.get(entry.id);
        if (!row) return entry;
        if (row.state === 'opened') return { ...entry, state: 'opened', opened: row.opened };
        if (row.state === 'sealed') return { ...entry, state: 'sealed', expires: row.expires };
        // The server forgets a secret after its deadline; what was known of it before stays true.
        if (row.state === 'gone' && (entry.state === 'opened' || entry.state === 'expired')) return entry;
        return { ...entry, state: row.state };
      }),
    );
  }
}

export const mine = new Mine();
