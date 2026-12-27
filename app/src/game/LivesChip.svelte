<script lang="ts">
  import { formatCountdown } from '@halo/game-utils';
  import { appLives } from '../state/lives.svelte';
  import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
  import Infinity from '@lucide/svelte/icons/infinity';
  import { t } from '../i18n';

  interface Props {
    gameId: string;
    /** Show the regeneration countdown next to the count. */
    timer?: boolean;
  }

  let { gameId, timer = false }: Props = $props();
  const view = $derived(appLives.view(gameId));
</script>

<span class="chip" class:empty={view.lives === 0} title={t('lives.label')}>
  <Gamepad2 size={13} aria-hidden="true" />
  {#if view.unlimited}
    <Infinity size={14} aria-hidden="true" />
  {:else}
    <span class="n">{view.lives}</span>
  {/if}
  {#if timer && !view.unlimited && view.nextInMs !== null}
    <span class="t">{t('lives.next', { time: formatCountdown(view.nextInMs) })}</span>
  {/if}
</span>

<style>
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: var(--radius-full);
    background: rgba(255, 77, 109, 0.14);
    color: #ff6b87;
    font-variant-numeric: tabular-nums;
    box-shadow: var(--lift), var(--shadow-1);
  }
  :global([data-theme='light']) .chip:not(.empty) {
    background: rgba(225, 29, 72, 0.08);
    color: #be123c;
  }
  .chip.empty {
    background: var(--fill-1);
    color: var(--color-text-muted);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .t {
    font-weight: 600;
    color: var(--color-text-muted);
  }
</style>
