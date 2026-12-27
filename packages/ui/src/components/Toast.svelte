<script lang="ts">
  import { toast } from './toast-state.svelte';
</script>

{#if toast.current}
  <aside class="toast-container" aria-live="polite">
    <div class="toast">
      {toast.current.message}
    </div>
  </aside>
{/if}

<style>
  .toast-container {
    position: fixed;
    top: calc(var(--safe-top) + var(--space-4));
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    z-index: 300;
    pointer-events: none;
  }

  .toast {
    background: var(--gradient-surface);
    color: var(--color-gold-light);
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-full);
    font-size: var(--text-sm);
    font-weight: 500;
    box-shadow:
      var(--lift),
      0 10px 28px rgba(2, 0, 12, 0.6);
    animation: fadeInDown var(--motion-base) var(--ease-spring);
  }

  @keyframes fadeInDown {
    from {
      transform: translateY(-10px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
</style>
