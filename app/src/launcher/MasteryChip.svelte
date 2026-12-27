<script lang="ts">
  import type { GameMasteryProgress } from '@halo/game-utils';
  import BadgeIcon from '../ui/BadgeIcon.svelte';

  let { mastery }: { mastery: GameMasteryProgress } = $props();
</script>

<span class="chip" style:--tier-color={mastery.color} title="{mastery.title} Mastery">
  <BadgeIcon name={mastery.badge} size={11} /> Lv.{mastery.level}
</span>

<style>
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 10px;
    font-weight: 700;
    color: var(--tier-color, var(--color-text));
    background: var(--color-surface-2);
    padding: 1px 5px;
    border-radius: var(--radius-full);
    white-space: nowrap;
    box-shadow: var(--lift), var(--shadow-1);
  }

  :global([data-theme='light']) .chip {
    color: color-mix(in srgb, var(--tier-color, var(--color-text)) 75%, #120d2b);
  }
</style>
