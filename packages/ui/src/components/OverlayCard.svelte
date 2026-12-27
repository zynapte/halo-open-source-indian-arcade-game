<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    /** `center` keeps buttons at their own width; `stretch` makes them full width. */
    align?: 'stretch' | 'center';
    gap?: 3 | 4 | 5;
    /** Sits above other overlays, e.g. errors. */
    raised?: boolean;
    children: Snippet;
    /** Content beside the card, such as a sheet opened from it. */
    extra?: Snippet;
  }

  let { title, align = 'stretch', gap = 4, raised = false, children, extra }: Props = $props();
</script>

<div class="overlay" class:raised>
  <div class="card" style:align-items={align} style:gap="var(--space-{gap})">
    {#if title}<h2>{title}</h2>{/if}
    {@render children()}
  </div>
  {@render extra?.()}
</div>

<style>
  .overlay {
    position: absolute;
    inset: 0;
    background: var(--scrim);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-5);
    z-index: 60;
  }

  .raised {
    z-index: 70;
  }

  .card {
    width: 100%;
    max-width: 320px;
    background: var(--gradient-surface);
    border-radius: var(--radius-lg);
    padding: var(--space-6) var(--space-5);
    display: flex;
    flex-direction: column;
    text-align: center;
    box-shadow: var(--lift), var(--shadow-2);
  }

  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-2xl);
    color: var(--color-text);
  }
</style>
