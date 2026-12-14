<script lang="ts">
  import { t } from '../lib/i18n.svelte.ts';
  import { router } from '../lib/router.svelte.ts';
</script>

<main class="main mid">
  <div class="card narrow">
    <h1>{t('lost.h1')}</h1>
    <p class="lead">{t('lost.lead')}</p>
    <ewo-button variant="primary" onclick={() => router.go('/')}>{t('lost.home')}</ewo-button>
  </div>
</main>
