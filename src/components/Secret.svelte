<script lang="ts">
  /* The read page, open to anyone with the link.
   *
   * It never shows the secret on arrival: it says what is about to happen and waits for a press,
   * because the press is what destroys it. The server hands the block over and clears it in the
   * same step, so a wrong passphrase is retried here in the tab, against the block already in
   * memory — which is why the message says not to close it.
   */
  import { onMount } from 'svelte';
  import { t } from '../lib/i18n.svelte.ts';
  import { head, open } from '../lib/api.ts';
  import { readFragment, unseal, CannotOpen } from '../lib/crypto.ts';
  import { left } from '../lib/format.ts';
  import { toast } from '../../vendor/ewo/elements/toaster.js';
  import Wax from './Wax.svelte';

  let { id }: { id: string } = $props();

  type View = 'looking' | 'sealed' | 'gone' | 'broken' | 'open';
  let view = $state<View>('looking');
  let wantsPass = $state(false);
  let passphrase = $state('');
  let expires = $state(0);
  let busy = $state(false);
  let error = $state('');
  let plain = $state('');
  let copied = $state(false);

  // The key never leaves this page: it is read once, out of the fragment, and kept in memory.
  const fragment = readFragment(location.hash);
  // The block, once the server has handed it over. From then on it exists only here.
  let held: { blob: string; iv: string } | null = null;

  onMount(async () => {
    if (!fragment) {
      view = 'broken';
      return;
    }
    const row = await head(id);
    if (row.state === 'gone') {
      view = 'gone';
      return;
    }
    wantsPass = row.pass;
    expires = row.expires;
    view = 'sealed';
  });

  async function breakSeal() {
    if (!fragment) return;
    busy = true;
    error = '';
    try {
      if (!held) {
        const taken = await open(id);
        if (taken.state === 'gone') {
          view = 'gone';
          return;
        }
        held = { blob: taken.blob, iv: taken.iv };
      }
      plain = await unseal(held.blob, held.iv, fragment.linkKey, fragment.salt, passphrase || null);
      view = 'open';
    } catch (e) {
      // A wrong passphrase, or a link that was tampered with. The block stays in memory for another try.
      error = e instanceof CannotOpen && (wantsPass || fragment.salt) ? t('read.wrong') : t('read.broken');
    } finally {
      busy = false;
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(plain);
      copied = true;
      toast(t('open.copied'));
      setTimeout(() => (copied = false), 2000);
    } catch {
      /* Nothing to do: the secret is on screen to select. */
    }
  }
</script>

<main class="main mid">
  {#if view === 'looking'}
    <div class="card"><p class="lead">…</p></div>
  {:else if view === 'open'}
    <div class="card">
      <Wax broken />
      <h1>{t('open.h1')}</h1>
      <div class="plate">
        <pre>{plain}</pre>
        <ewo-button onclick={copy}>{copied ? t('open.copied') : t('open.copy')}</ewo-button>
      </div>
      <p class="meta strong"><span>{t('open.spent')}</span></p>
    </div>
  {:else if view === 'gone'}
    <div class="card narrow">
      <Wax broken small />
      <h1>{t('gone.h1')}</h1>
      <p class="lead">{t('gone.lead')}</p>
      <p class="meta"><span>{t('gone.note')}</span></p>
    </div>
  {:else if view === 'broken'}
    <div class="card narrow">
      <Wax broken small />
      <h1>{t('gone.h1')}</h1>
      <p class="lead">{t('read.broken')}</p>
    </div>
  {:else}
    <div class="card">
      <Wax />
      <h1>{t('read.h1')}</h1>
      <p class="lead">{t('read.lead')}</p>
      {#if wantsPass || fragment?.salt}
        <div style="width:100%;max-width:320px;text-align:left">
          <ewo-field
            label={t('read.pass')}
            hint={t('read.passHint')}
            type="text"
            autocomplete="off"
            value={passphrase}
            error={error || undefined}
            oninput={(e: CustomEvent<{ value: string }>) => {
              passphrase = e.detail.value;
              error = '';
            }}
          ></ewo-field>
        </div>
      {:else if error}
        <p class="meta strong"><span>{error}</span></p>
      {/if}
      <ewo-button variant="primary" size="lg" disabled={busy} onclick={breakSeal}>
        {busy ? t('read.opening') : t('read.action')}
      </ewo-button>
      <p class="meta">
        <span>{t('read.meta')}{expires ? ` · ${left(expires - Date.now())} ${t('read.left')}` : ''}</span>
      </p>
    </div>
  {/if}
</main>
