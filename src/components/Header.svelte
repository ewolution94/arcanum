<script lang="ts">
  /* Only the primary ways out: the explainer, your own list, and the two switches
     (learnings/ui-preferences.md — the header carries only the primary actions). */
  import { t, locale, setLanguage } from '../lib/i18n.svelte.ts';
  import { theme } from '../lib/theme.svelte.ts';
  import { router } from '../lib/router.svelte.ts';
  import { mine } from '../lib/mine.svelte.ts';

  let { creator = false }: { creator?: boolean } = $props();
  const lang = $derived(locale());
  /* Which of the three you are on. Styled from app.css, since Folio's button has no state of its
     own for it; aria-current rides along for anything that reads the bar rather than looks at it. */
  const here = $derived(router.route.page);
  const on = (page: string) => (here === page ? 'page' : undefined);
</script>

<header class="bar">
  <button class="wordmark" onclick={() => router.go('/')} type="button">{t('app.name')}</button>
  <div class="right">
    {#if creator}
      <ewo-button class="new" size="sm" variant="quiet" aria-current={on('create')} onclick={() => router.go('/')}>
        <span class="wide">{t('nav.new')}</span><span class="narrow">{t('nav.newShort')}</span>
      </ewo-button>
      <ewo-button size="sm" variant="quiet" aria-current={on('mine')} onclick={() => router.go('/mine')}>
        <span class="wide">{t('nav.mine')}</span><span class="narrow">{t('nav.mineShort')}</span>{mine.waiting
          ? ` (${mine.waiting})`
          : ''}
      </ewo-button>
    {/if}
    <ewo-button size="sm" variant="quiet" aria-current={on('how')} onclick={() => router.go('/how')}>
      <span class="wide">{t('nav.how')}</span><span class="narrow">{t('nav.howShort')}</span>
    </ewo-button>
    <ewo-segmented
      size="sm"
      value={lang}
      label={t('nav.language')}
      onchange={(e: CustomEvent<{ value: string }>) => setLanguage(e.detail.value as 'en' | 'de')}
    >
      <option value="en">EN</option>
      <option value="de">DE</option>
    </ewo-segmented>
    <ewo-button
      size="sm"
      variant="quiet"
      icon
      label={t(theme.resolved === 'dark' ? 'nav.light' : 'nav.dark')}
      onclick={() => theme.set(theme.resolved === 'dark' ? 'light' : 'dark')}
    >
      {#if theme.resolved === 'dark'}
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
        </svg>
      {:else}
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        </svg>
      {/if}
    </ewo-button>
  </div>
</header>
