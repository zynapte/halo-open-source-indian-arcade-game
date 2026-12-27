<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    variant?: 'primary' | 'secondary' | 'gold' | 'ghost' | 'danger';
    size?: 'md' | 'lg';
    loading?: boolean;
    disabled?: boolean;
    onclick?: (e: MouseEvent) => void;
    children?: Snippet;
  }

  let {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    onclick,
    children,
  }: Props = $props();
</script>

<button type="button" class="btn btn-{variant} btn-{size}" disabled={disabled || loading} {onclick}>
  {#if loading}
    <span class="spinner"></span>
  {/if}
  {#if children}
    {@render children()}
  {/if}
</button>

<style>
  /* Flat button: solid fill, no gloss or edge; pressing dims it slightly. */
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    font-family: var(--font-display);
    font-weight: 600;
    letter-spacing: 0.01em;
    border-radius: var(--radius-md);
    cursor: pointer;
    min-height: 48px;
    padding: 0 var(--space-5);
    color: #fff;
    transition:
      transform var(--motion-fast) var(--ease-out),
      filter var(--motion-fast);
  }

  .btn:active:not(:disabled) {
    transform: scale(0.98);
    filter: brightness(0.92);
  }

  .btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  /* The one call-to-action look. */
  .btn-primary {
    background: var(--gradient-green);
  }

  .btn-secondary {
    background: var(--fill-3);
    color: var(--color-text);
  }

  /* Gold is kept for reward moments. */
  .btn-gold {
    background: var(--gradient-gold);
    color: #2a1a00;
  }

  .btn-ghost {
    background: transparent;
    color: var(--color-text-muted);
  }

  .btn-ghost:active:not(:disabled) {
    background: var(--fill-2);
    filter: none;
  }

  .btn-danger {
    background: var(--gradient-pink);
  }

  .btn-md {
    font-size: var(--text-md);
    height: 48px;
  }

  .btn-lg {
    font-size: var(--text-lg);
    height: 56px;
    border-radius: var(--radius-lg);
  }

  .spinner {
    width: 18px;
    height: 18px;
    border: 2px solid rgba(0, 0, 0, 0.2);
    border-top-color: currentColor;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
