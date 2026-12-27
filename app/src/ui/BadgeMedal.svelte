<script lang="ts">
  import Lock from '@lucide/svelte/icons/lock';
  import type { Badge } from '@halo/game-utils';
  import BadgeIcon from './BadgeIcon.svelte';

  interface Props {
    badge: Badge;
    locked?: boolean;
    size?: number;
  }

  let { badge, locked = false, size = 64 }: Props = $props();
</script>

<span
  class="medal"
  class:locked
  class:milestone={badge.milestone && !locked}
  style:--c={badge.color}
  style:--s="{size}px"
>
  <span class="face">
    {#if locked}
      <Lock size={size * 0.34} aria-hidden="true" />
    {:else}
      <BadgeIcon name={badge.icon} size={size * 0.4} />
      <span class="num">{badge.level}</span>
    {/if}
  </span>
</span>

<style>
  .medal {
    --hex: polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%);
    display: inline-flex;
    width: var(--s);
    height: var(--s);
    flex-shrink: 0;
    clip-path: var(--hex);
    background: linear-gradient(135deg, #fff, var(--c) 45%, #fff);
    padding: calc(var(--s) * 0.05);
  }
  .face {
    flex: 1;
    clip-path: var(--hex);
    background: radial-gradient(
      circle at 50% 30%,
      color-mix(in srgb, var(--c) 28%, #14111f),
      #0f0d18
    );
    color: var(--c);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0;
  }
  .num {
    font-family: var(--font-display);
    font-weight: 800;
    font-size: calc(var(--s) * 0.2);
    line-height: 1;
    color: #fff;
  }
  .locked {
    background: #2a2a3d;
  }
  .locked .face {
    background: #14141f;
    color: var(--color-text-muted);
  }
  :global([data-theme='light']) .locked {
    background: #cbd5e1;
  }
  :global([data-theme='light']) .locked .face {
    background: #f1f5f9;
    color: #94a3b8;
  }
  .milestone {
    filter: drop-shadow(0 0 10px var(--c));
    animation: hs-pulse 2.4s ease-in-out infinite;
    animation-play-state: var(--ambient);
  }
</style>
