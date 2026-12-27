<script lang="ts">
  import Share2 from '@lucide/svelte/icons/share-2';

  interface Props {
    label: string;
    onclick: () => void;
  }

  let { label, onclick }: Props = $props();
</script>

<button type="button" class="share-badge" {onclick}>
  <Share2 size={14} aria-hidden="true" />
  {label}
</button>

<style>
  .share-badge {
    align-self: center;
    font: inherit;
    font-size: var(--text-sm);
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 0;
    background: transparent;
    color: var(--color-accent);
    cursor: pointer;
  }
</style>
