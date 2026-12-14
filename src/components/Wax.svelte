<script lang="ts">
  /* The seal. Intact it carries the monogram; broken it lies in two pieces and never goes back.
     It is a picture that changes once — no tearing, no wobble (learnings/ui-preferences.md). */
  let { broken = false, small = false }: { broken?: boolean; small?: boolean } = $props();
</script>

<svg class="wax" class:broken class:sm={small} viewBox="0 0 80 80" aria-hidden="true">
  {#if broken}
    <g transform="translate(-6 2) rotate(-7 40 40)">
      <path class="w" d="M40 6C28 6 18 12 12 22 6 32 6 48 12 58 18 68 28 74 40 74L33.5 60 42 46 32.5 32 40 20Z" />
    </g>
    <g transform="translate(6 -2) rotate(6 40 40)">
      <path class="w" d="M40 6C52 6 62 12 68 22 74 32 74 48 68 58 62 68 52 74 40 74L33.5 60 42 46 32.5 32 40 20Z" />
    </g>
  {:else}
    <path class="w" d="M40 6C52 6 62 12 68 22 74 32 74 48 68 58 62 68 52 74 40 74 28 74 18 68 12 58 6 48 6 32 12 22 18 12 28 6 40 6Z" />
    <path
      class="rim"
      d="M40 13c9.6 0 17.4 4.8 22.2 12.8 4.8 8 4.8 20.4 0 28.4C57.4 62.2 49.6 67 40 67s-17.4-4.8-22.2-12.8c-4.8-8-4.8-20.4 0-28.4C22.6 17.8 30.4 13 40 13Z"
    />
    <text class="mg" x="40" y="51">A</text>
  {/if}
</svg>
