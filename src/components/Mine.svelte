<script lang="ts">
  /* Your own links, from this browser's storage. The server is asked only what became of each one,
     and only this device can ask: it holds the owner tokens. */
  import { onMount } from 'svelte';
  import { t } from '../lib/i18n.svelte.ts';
  import { mine, type Entry } from '../lib/mine.svelte.ts';
  import { left, at } from '../lib/format.ts';
  import { SignedOut } from '../lib/api.ts';
  import { toast } from '../../vendor/ewo/elements/toaster.js';

  const say = (e: unknown) => toast(t(e instanceof SignedOut ? 'signedOut' : 'create.failed'));
  onMount(() => void mine.refresh().catch(() => {})); // no answer: the list stays as it was last known

  const label = (e: Entry) =>
    e.state === 'opened' ? t('mine.opened') : e.state === 'expired' ? t('mine.expired') : e.state === 'gone' ? t('mine.goneState') : t('mine.sealed');

  const when = (e: Entry) => {
    if (e.state === 'opened' && e.opened) return at(e.opened);
    if (e.state === 'sealed') return `${left(e.expires - Date.now())} ${t('read.left')}`;
    return '';
  };
</script>

<main class="main">
  <div class="sheet">
    <h1>{t('mine.h1')}</h1>
    <p class="lead">{t('mine.lead')}</p>

    {#if mine.entries.length === 0}
      <ewo-empty>{t('mine.empty')}</ewo-empty>
    {:else}
      <ul class="list">
        {#each mine.entries as entry (entry.id)}
          <li>
            <span class="state {entry.state}">{label(entry)}</span>
            <span class="name">{entry.name || entry.id}</span>
            <span class="when">{when(entry)}</span>
            {#if entry.state === 'sealed'}
              <ewo-button size="sm" variant="quiet" onclick={() => mine.takeBack(entry.id).catch(say)}>
                {t('mine.withdraw')}
              </ewo-button>
            {:else}
              <ewo-button size="sm" variant="quiet" onclick={() => mine.forget(entry.id)}>
                {t('mine.forget')}
              </ewo-button>
            {/if}
          </li>
        {/each}
      </ul>
      <p class="meta"><span>{t('mine.nolink')}</span></p>
    {/if}
    <p class="meta"><span>{t('mine.note')}</span></p>
  </div>
</main>
