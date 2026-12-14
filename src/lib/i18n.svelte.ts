/**
 * English first, German a switch away (CLAUDE.md). The choice lives under `ewo:lang`, the family's
 * key, so a device that has picked a language in another of the apps opens Arcanum in it too.
 * public/boot.js applies it before first paint.
 *
 * The words are in `strings.ts`: `t('key')` in a template updates when the language changes.
 */

import { themeShift } from '../../vendor/ewo/elements/theme-shift.js';
import { en, de } from './strings.ts';
import type { Key } from './strings.ts';

export type Locale = 'de' | 'en';
export type LangChoice = Locale | 'system';

const STORE = 'ewo:lang';

function stored(): LangChoice {
  try {
    const value = localStorage.getItem(STORE);
    if (value === 'de' || value === 'en') return value;
  } catch {}
  return 'system';
}

/** Nothing picked: the device's own language if it is German, else English. */
const resolve = (choice: LangChoice): Locale =>
  choice !== 'system' ? choice : navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en';

export const i18n = $state({ choice: stored() });
let shown = $state<Locale>(resolve(i18n.choice));
document.documentElement.lang = shown;

export const locale = (): Locale => shown;

/** A pick: the page follows under Folio's veil, unless the language on screen stays the same. */
export function setLanguage(next: LangChoice) {
  i18n.choice = next;
  try {
    if (next === 'system') localStorage.removeItem(STORE);
    else localStorage.setItem(STORE, next);
  } catch {}
  const lang = resolve(next);
  if (lang === shown) return;
  themeShift(() => {
    shown = lang;
    document.documentElement.lang = lang;
  });
}

/** English is the reference: a key German leaves out shows in English. */
export function t(key: Key): string {
  const lang = locale();
  if (lang === 'de') return de[key] ?? en[key];
  return en[key];
}
