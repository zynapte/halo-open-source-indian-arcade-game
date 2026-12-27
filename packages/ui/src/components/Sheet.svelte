<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  interface Props {
    open: boolean;
    title?: string;
    onclose: () => void;
    children?: Snippet;
  }

  let { open, title, onclose, children }: Props = $props();
</script>

{#if open}
  <div class="scrim" onclick={onclose} role="presentation">
    <div
      class="sheet"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => {
        if (e.key === 'Escape') onclose();
      }}
    >
      <div class="handle"></div>
      {#if title}
        <div class="header">
          <h2>{title}</h2>
          <button type="button" class="close-btn" onclick={onclose} aria-label="Close"
            ><Icon name="close" size={18} /></button
          >
        </div>
      {/if}
      <div class="content">
        {#if children}
          {@render children()}
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    background: var(--scrim);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    z-index: 100;
  }

  .sheet {
    width: 100%;
    max-width: 480px;
    background: var(--gradient-surface);
    box-shadow:
      0 -18px 48px rgba(2, 0, 12, 0.6),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    padding: var(--space-4) var(--space-4) calc(var(--space-6) + var(--safe-bottom));
    animation: slideUp var(--motion-base) var(--ease-spring);
  }

  .handle {
    width: 36px;
    height: 4px;
    background: rgba(255, 255, 255, 0.2);
    border-radius: var(--radius-full);
    margin: 0 auto var(--space-4);
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-4);
  }

  h2 {
    margin: 0;
    font-size: var(--text-xl);
    font-family: var(--font-royal);
    letter-spacing: 0.5px;
    color: var(--color-gold-light);
  }

  .close-btn {
    background: transparent;
    color: var(--color-text-muted);
    font-size: var(--text-lg);
    cursor: pointer;
    padding: var(--space-2);
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  @keyframes slideUp {
    from {
      transform: translateY(100%);
    }
    to {
      transform: translateY(0);
    }
  }
</style>
