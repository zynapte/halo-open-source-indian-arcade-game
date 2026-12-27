<script lang="ts">
  import type { Component } from 'svelte';
  import Coins from '@lucide/svelte/icons/coins';

  interface Props {
    glyph: Component<{ size?: number }>;
    name: string;
    desc: string;
    /** "You have 2" style line for stockable items. */
    owned?: string | null;
    cost: number;
    affordable: boolean;
    onbuy: () => void;
  }

  let { glyph: Glyph, name, desc, owned = null, cost, affordable, onbuy }: Props = $props();
</script>

<li class="item">
  <span class="glyph"><Glyph size={22} /></span>
  <div class="text">
    <strong>{name}</strong>
    <small>{desc}</small>
    {#if owned}<small class="have">{owned}</small>{/if}
  </div>
  <button type="button" class="buy" class:poor={!affordable} onclick={onbuy}>
    <Coins size={14} aria-hidden="true" />
    {cost}
  </button>
</li>

<style>
  .item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-lg);
    background: var(--gradient-surface);
    box-shadow: var(--lift), var(--shadow-1);
    list-style: none;
  }

  .glyph {
    width: 44px;
    height: 44px;
    border-radius: var(--radius-sm);
    background: var(--gradient-royal);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    flex: none;
  }

  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  small {
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  .have {
    color: var(--color-gold);
  }

  .buy {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 10px 16px;
    border-radius: var(--radius-full);
    background: var(--gradient-gold);
    color: #2a1a00;
    font-family: var(--font-display);
    font-weight: 700;
    cursor: pointer;
    flex: none;
    transition: transform var(--motion-fast) var(--ease-out);
  }

  .buy.poor {
    filter: saturate(0.3);
    opacity: 0.6;
  }
</style>
