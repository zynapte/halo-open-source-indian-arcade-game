<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label: string;
    onclick?: (e: MouseEvent) => void;
    children?: Snippet;
  }

  let { label, onclick, children }: Props = $props();
</script>

<button type="button" class="icon-btn" aria-label={label} title={label} {onclick}>
  {#if children}
    {@render children()}
  {/if}
</button>

<style>
  .icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    background: var(--gradient-surface);
    border-radius: var(--radius-full);
    color: var(--color-text);
    cursor: pointer;
    transition:
      transform var(--motion-fast) var(--ease-out),
      background var(--motion-fast);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .icon-btn:active {
    transform: scale(0.92);
  }
</style>
