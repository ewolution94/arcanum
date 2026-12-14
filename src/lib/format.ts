import { locale, t } from './i18n.svelte.ts';

/** "23 hours", "4 days", "less than a minute" — never a clock time, which would date the page. */
export function left(ms: number): string {
  if (ms <= 60e3) return t('time.soon');
  const minutes = Math.round(ms / 60e3);
  if (minutes < 60) return `${minutes} ${t('time.minutes')}`;
  const hours = Math.round(ms / 3600e3);
  if (hours < 48) return `${hours} ${hours === 1 ? t('time.hour') : t('time.hours')}`;
  const days = Math.round(ms / 864e5);
  return `${days} ${days === 1 ? t('time.day') : t('time.days')}`;
}

/** When a secret was opened, in the reader's own terms. */
export function at(ms: number): string {
  return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms));
}
