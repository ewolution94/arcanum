<script lang="ts">
  import { tick } from 'svelte';
  /* Where you seal one. Behind Cloudflare Access in production, so this page is the owner's alone.
     The link that comes out is never put in the address bar or in history: it carries the key. */
  import { t } from '../lib/i18n.svelte.ts';
  import { seal, makePassword } from '../lib/crypto.ts';
  import { make, SignedOut, type Span } from '../lib/api.ts';
  import { mine } from '../lib/mine.svelte.ts';
  import { copyOr } from '../lib/copy.ts';
  import { router } from '../lib/router.svelte.ts';
  import { toast } from '../../vendor/ewo/elements/toaster.js';
  import Steps from './Steps.svelte';
  import Wax from './Wax.svelte';

  const MAX = 4000;

  let secret = $state('');
  let name = $state('');
  let span = $state<Span>('day');
  let wantsPass = $state(false);
  let passphrase = $state('');
  let busy = $state(false);
  let error = $state('');
  let link = $state('');
  let hadPass = $state(false);
  let passError = $state('');
  let copied = $state(false);
  let shown = $state<HTMLElement>();
  /** The link is nowhere but on this page: leaving without a copy of it loses the secret. */
  let safe = $state(false);
  let leaving = $state<(() => void) | null>(null);
  let question = $state<HTMLElement>();

  $effect(() => {
    if (!link || safe) return;
    router.guard = (leave) => {
      leaving = leave;
      void tick().then(() => question?.scrollIntoView({ block: 'nearest' }));
    };
    const stay = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener('beforeunload', stay);
    return () => {
      router.guard = null;
      removeEventListener('beforeunload', stay);
    };
  });

  async function go() {
    if (!secret.trim()) {
      error = t('create.empty');
      return;
    }
    // Switched on and left empty: never a link that opens without one.
    if (wantsPass && !passphrase.trim()) {
      passError = t('create.passEmpty');
      return;
    }
    busy = true;
    error = '';
    try {
      const sealed = await seal(secret, wantsPass ? passphrase : null);
      const made = await make({ blob: sealed.blob, iv: sealed.iv, pass: sealed.pass, span });
      mine.add({ id: made.id, owner: made.owner, name: name.trim(), created: Date.now(), expires: made.expires });
      link = `${location.origin}/s/${made.id}#k=${sealed.fragment}`;
      hadPass = sealed.pass;
      // Nothing of it stays in the page's state once the link exists.
      secret = '';
      passphrase = '';
      name = '';
    } catch (e) {
      error = t(e instanceof SignedOut ? 'signedOut' : 'create.failed');
    } finally {
      busy = false;
    }
  }

  async function copy() {
    if (!(await copyOr(link, shown))) return toast(t('copy.refused'));
    copied = safe = true;
    leaving = null;
    toast(t('ready.copied'));
    setTimeout(() => (copied = false), 2000);
  }

  /** Copied by hand: as good as the button, and the question is answered. */
  function taken() {
    safe = true;
    leaving = null;
  }

  function leave() {
    const go = leaving;
    router.guard = null;
    leaving = null;
    go?.();
  }

  function again() {
    if (!safe) return void (leaving = clear);
    clear();
  }

  function clear() {
    safe = false;
    link = '';
    hadPass = false;
    wantsPass = false;
    span = 'day';
  }

  const fragmentOf = (url: string) => {
    const at = url.indexOf('#');
    return at < 0 ? ['', ''] : [url.slice(0, at), url.slice(at)];
  };
</script>

{#if link}
  {@const [head, frag] = fragmentOf(link)}
  <main class="main mid">
    <div class="card">
      <Wax small />
      <h1>{t('ready.h1')}</h1>
      <p class="lead">{t('ready.lead')}</p>
      <p class="link" bind:this={shown} oncopy={taken}>{head}<span class="frag">{frag}</span></p>
      <div class="row">
        <ewo-button variant="primary" size="lg" onclick={copy}>
          {copied ? t('ready.copied') : t('ready.copy')}
        </ewo-button>
        {#if leaving}
          <ewo-button variant="quiet" onclick={leave}>{t('ready.leave')}</ewo-button>
        {:else}
          <ewo-button variant="quiet" onclick={again}>{t('ready.again')}</ewo-button>
        {/if}
      </div>
      {#if leaving}
        <p class="meta strong" role="alert" bind:this={question}><span>{t('ready.uncopied')}</span></p>
      {/if}
      {#if hadPass}
        <p class="meta strong"><span>{t('ready.passNote')}</span></p>
      {/if}
      <p class="meta"><span>{t('ready.note')}</span></p>
    </div>
  </main>
{:else}
  <main class="main split">
    <div class="sheet">
      <h1>{t('create.h1')}</h1>
      <p class="lead">{t('create.lead')}</p>

      <ewo-field
        class="mono"
        label={t('create.secret')}
        placeholder={t('create.placeholder')}
        multiline
        rows="5"
        counter
        maxlength={MAX}
        value={secret}
        error={error || undefined}
        oninput={(e: CustomEvent<{ value: string }>) => {
          secret = e.detail.value;
          error = '';
        }}
      >
        <ewo-button
          slot="end"
          size="sm"
          onclick={() => {
            secret = makePassword();
            error = '';
          }}
        >
          {t('create.generate')}
        </ewo-button>
      </ewo-field>

      <ewo-field
        label={t('create.name')}
        hint={t('create.nameHint')}
        placeholder={t('create.namePlaceholder')}
        maxlength={60}
        value={name}
        oninput={(e: CustomEvent<{ value: string }>) => (name = e.detail.value)}
      ></ewo-field>

      <div>
        <p class="note" style="margin-bottom:8px">{t('create.expires')}</p>
        <ewo-segmented
          value={span}
          label={t('create.expires')}
          onchange={(e: CustomEvent<{ value: string }>) => (span = e.detail.value as Span)}
        >
          <option value="hour">{t('create.hour')}</option>
          <option value="day">{t('create.day')}</option>
          <option value="week">{t('create.week')}</option>
        </ewo-segmented>
      </div>

      <ewo-switch
        row
        checked={wantsPass}
        onchange={(e: CustomEvent<{ checked: boolean }>) => {
          wantsPass = e.detail.checked;
          passError = '';
        }}
      >
        {t('create.pass')}
        <span slot="hint">{t('create.passHint')}</span>
      </ewo-switch>

      {#if wantsPass}
        <ewo-field
          label={t('create.passLabel')}
          value={passphrase}
          autocomplete="off"
          error={passError || undefined}
          oninput={(e: CustomEvent<{ value: string }>) => {
            passphrase = e.detail.value;
            passError = '';
          }}
        ></ewo-field>
      {/if}

      <div class="row">
        <ewo-button variant="primary" size="lg" disabled={busy} onclick={go}>
          {busy ? t('create.sealing') : t('create.action')}
        </ewo-button>
        <span class="note">{t('create.note')}</span>
      </div>
    </div>

    <aside class="aside">
      <Steps />
      <ewo-button size="sm" variant="quiet" onclick={() => router.go('/how')}>{t('how.readWhole')}</ewo-button>
    </aside>
  </main>
{/if}
