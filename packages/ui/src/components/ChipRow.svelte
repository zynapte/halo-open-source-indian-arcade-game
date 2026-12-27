<script lang="ts" generics="T extends string | null">
  interface Item {
    id: T;
    label: string;
    accent?: string;
  }

  interface Props {
    items: Item[];
    value: T;
    /** `shelf`: home categories. `tab`: the big game tabs. `mode`: the smaller mode switches. */
    kind?: 'shelf' | 'tab' | 'mode';
    onpick: (id: T) => void;
  }

  let { items, value, kind = 'mode', onpick }: Props = $props();

  let row: HTMLDivElement;

  /** A long row (level numbers) must open showing the selected chip. */
  $effect(() => {
    if (items.length === 0 || value === null) return;
    const on = row.querySelector<HTMLElement>('[aria-selected="true"]');
    if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - row.clientWidth / 2;
  });
</script>

<div class="chips" role="tablist" bind:this={row}>
  {#each items as item (item.id)}
    <button
      type="button"
      role="tab"
      class="chip {kind}"
      class:on={value === item.id}
      aria-selected={value === item.id}
      style:--accent={item.accent}
      onclick={() => onpick(item.id)}
    >
      {item.label}
    </button>
  {/each}
</div>

<style>
  .chips {
    display: flex;
    flex: none;
    gap: var(--space-2);
    overflow-x: auto;
    scrollbar-width: none;
    padding-bottom: 2px;
  }

  .chip {
    flex: none;
    padding: 8px 14px;
    border: 0;
    border-radius: var(--radius-full);
    background: var(--fill-2);
    color: var(--color-text-muted);
    font-family: var(--font-display);
    font-weight: 700;
    font-size: var(--text-sm);
    cursor: pointer;
    white-space: nowrap;
  }

  .shelf {
    min-height: 40px;
    padding: 0 var(--space-4);
    color: var(--color-text);
    font-family: var(--font-ui);
    font-weight: 600;
  }

  .shelf.on {
    background: var(--color-gold);
    color: #1b1400;
  }

  .tab.on {
    background: var(--gradient-gold);
    color: #2a1a00;
  }

  .mode.on {
    background: var(--fill-3);
    color: var(--color-text);
  }
</style>
