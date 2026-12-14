// Mirrors public/boot.js, which applies the theme before first paint; keep them in step.
// The order: this device's pick, then the system's.
import { themeShift } from '../../vendor/ewo/elements/theme-shift.js';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORE = 'arcanum:theme';
const PAGE = { light: '#f2eee5', dark: '#16181d' };
const media = matchMedia('(prefers-color-scheme: dark)');

function load(): ThemePreference {
  try {
    const value = localStorage.getItem(STORE);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

class Theme {
  preference = $state<ThemePreference>(load());
  #systemDark = $state(media.matches);
  resolved = $derived<'light' | 'dark'>(
    this.preference === 'system' ? (this.#systemDark ? 'dark' : 'light') : this.preference
  );

  constructor() {
    media.addEventListener('change', (e) => (this.#systemDark = e.matches));
  }

  /** The control answers the tap at once; the page follows under Folio's veil (themeShift). */
  set(next: ThemePreference) {
    if (next === this.preference) return;
    const before = this.resolved;
    this.preference = next;
    if (this.resolved === before) this.#apply(next);
    else themeShift(() => this.#apply(next));
  }

  #apply(next: ThemePreference) {
    const root = document.documentElement;
    if (next === 'system') delete root.dataset.theme;
    else root.dataset.theme = next;
    try {
      if (next === 'system') localStorage.removeItem(STORE);
      else localStorage.setItem(STORE, next);
    } catch {}
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.remove();
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = PAGE[this.resolved];
    document.head.append(meta);
  }
}

export const theme = new Theme();
