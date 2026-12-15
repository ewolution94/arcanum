<script lang="ts">
  import { router } from './lib/router.svelte.ts';
  import Header from './components/Header.svelte';
  import Create from './components/Create.svelte';
  import Secret from './components/Secret.svelte';
  import How from './components/How.svelte';
  import Mine from './components/Mine.svelte';
  import Lost from './components/Lost.svelte';

  const route = $derived(router.route);
  // The create side's own ways (Your links) are no use to a reader who only has a link.
  const creator = $derived(route.page !== 'secret');
</script>

<div class="page">
  <Header {creator} />
  {#if route.page === 'create'}
    {#key router.nonce}
      <Create />
    {/key}
  {:else if route.page === 'secret'}
    <Secret id={route.id} />
  {:else if route.page === 'how'}
    <How />
  {:else if route.page === 'mine'}
    <Mine />
  {:else}
    <Lost />
  {/if}
</div>
<ewo-toaster></ewo-toaster>
