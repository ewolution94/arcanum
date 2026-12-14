<script lang="ts">
  /* Where you seal one. Behind Cloudflare Access in production, so this page is the owner's alone.
     The link that comes out is never put in the address bar or in history: it carries the key. */
  import { t } from '../lib/i18n.svelte.ts';
  import { seal, makePassword } from '../lib/crypto.ts';
  import { make, type Span } from '../lib/api.ts';
  import { mine } from '../lib/mine.svelte.ts';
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
  let copied = $state(false);

  async function go() {
    if (!secret.trim()) {
      error = t('create.empty');
      return;
    }
    busy = true;
    error = '';
    try {
      const sealed = await seal(secret, wantsPass && passphrase ? passphrase : null);
      const made = await make({ blob: sealed.blob, iv: sealed.iv, pass: sealed.pass, span });
      mine.add({ id: made.id, owner: made.owner, name: name.trim(), created: Date.now(), expires: made.expires });
      link = `${location.origin}/s/${made.id}#k=${sealed.fragment}`;
      hadPass = sealed.pass;
      // Nothing of it stays in the page's state once the link exists.
      secret = '';
      passphrase = '';
      name = '';
    } catch {
      error = t('create.failed');
    } finally {
      busy = false;
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      copied = true;
      toast(t('ready.copied'));
      setTimeout(() => (copied = false), 2000);
    } catch {
      /* A browser that refuses the clipboard: the link is on screen to select. */
    }
  }

  function again() {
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
      <p class="link">{head}<span class="frag">{frag}</span></p>
      <div class="row">
        <ewo-button variant="primary" size="lg" onclick={copy}>
          {copied ? t('ready.copied') : t('ready.copy')}
        </ewo-button>
        <ewo-button variant="quiet" onclick={again}>{t('ready.again')}</ewo-button>
      </div>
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
        onchange={(e: CustomEvent<{ checked: boolean }>) => (wantsPass = e.detail.checked)}
      >
        {t('create.pass')}
        <span slot="hint">{t('create.passHint')}</span>
      </ewo-switch>

      {#if wantsPass}
        <ewo-field
          label={t('create.passLabel')}
          value={passphrase}
          autocomplete="off"
          oninput={(e: CustomEvent<{ value: string }>) => (passphrase = e.detail.value)}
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
