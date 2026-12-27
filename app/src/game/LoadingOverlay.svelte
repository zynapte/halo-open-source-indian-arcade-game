<script lang="ts">
  import { Spinner } from '@halo/ui';

  interface Props {
    title: string;
  }

  let { title }: Props = $props();
</script>

<div class="loading-overlay">
  <Spinner size={36} />
  <p class="title">{title}</p>
</div>

<style>
  .loading-overlay {
    position: absolute;
    inset: 0;
    background: var(--color-bg);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    z-index: 50;
  }

  .title {
    font-family: var(--font-display);
    font-size: var(--text-lg);
    color: var(--color-text);
  }
</style>
