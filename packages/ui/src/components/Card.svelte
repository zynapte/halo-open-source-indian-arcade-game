<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    accent?: string;
    onclick?: () => void;
    children?: Snippet;
  }

  let { accent, onclick, children }: Props = $props();
</script>

{#if onclick}
  <button
    type="button"
    class="card clickable-card"
    style:--card-accent={accent || 'transparent'}
    {onclick}
  >
    {#if children}
      {@render children()}
    {/if}
  </button>
{:else}
  <div class="card" style:--card-accent={accent || 'transparent'}>
    {#if children}
      {@render children()}
    {/if}
  </div>
{/if}

<style>
  .card {
    background: var(--gradient-surface);
    border-radius: var(--radius-md);
    padding: var(--space-4);
    position: relative;
    overflow: hidden;
    transition: transform var(--motion-fast) var(--ease-out);
    font-family: inherit;
    color: inherit;
    text-align: inherit;
    width: 100%;
    display: block;
    box-shadow: var(--lift), var(--shadow-1);
  }

  .clickable-card {
    cursor: pointer;
    box-shadow: var(--lift), var(--shadow-1);
  }

  .clickable-card:active {
    transform: scale(0.98);
  }
</style>
