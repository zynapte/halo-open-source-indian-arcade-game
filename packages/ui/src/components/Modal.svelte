<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    open: boolean;
    title: string;
    onclose: () => void;
    children?: Snippet;
    actions?: Snippet;
  }

  let { open, title, onclose, children, actions }: Props = $props();
</script>

{#if open}
  <div class="modal-scrim" onclick={onclose} role="presentation">
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => {
        if (e.key === 'Escape') onclose();
      }}
    >
      <div class="header">
        <h2>{title}</h2>
      </div>
      <div class="body">
        {#if children}
          {@render children()}
        {/if}
      </div>
      {#if actions}
        <div class="actions">
          {@render actions()}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .modal-scrim {
    position: fixed;
    inset: 0;
    background: var(--scrim);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-4);
    z-index: 200;
  }

  .modal {
    width: 100%;
    max-width: 360px;
    background: var(--gradient-surface);
    border-radius: var(--radius-lg);
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    animation: scaleIn var(--motion-base) var(--ease-spring);
    box-shadow: var(--lift), var(--shadow-2);
  }

  h2 {
    margin: 0;
    font-size: var(--text-xl);
    font-family: var(--font-royal);
    letter-spacing: 0.01em;
    color: var(--color-text);
  }

  .body {
    color: var(--color-text-muted);
    font-size: var(--text-md);
    line-height: 1.5;
  }

  .actions {
    display: flex;
    gap: var(--space-3);
    justify-content: flex-end;
  }

  @keyframes scaleIn {
    from {
      transform: scale(0.95);
      opacity: 0;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }
</style>
