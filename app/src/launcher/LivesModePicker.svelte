<script lang="ts">
  import { livesFor } from '@halo/game-utils';
  import Armchair from '@lucide/svelte/icons/armchair';
  import Flame from '@lucide/svelte/icons/flame';
  import Shield from '@lucide/svelte/icons/shield';
  import { appLivesMode } from '../state/lives-mode.svelte';
  import { t } from '../i18n';

  interface Props {
    gameId: string;
    /** Lives the game gives in Standard (shown so the choice is concrete). */
    baseLives: number;
  }

  let { gameId, baseLives }: Props = $props();

  const ICONS = { relaxed: Armchair, standard: Shield, hardcore: Flame } as const;
  let modes = $derived(appLivesMode.available(gameId));
  let active = $derived(appLivesMode.modeFor(gameId));
</script>

<div class="picker" role="radiogroup" aria-label={t('livesMode.title')}>
  <span class="title">{t('livesMode.title')}</span>
  <div class="options">
    {#each modes as mode (mode)}
      {@const Icon = ICONS[mode]}
      <button
        type="button"
        class="option"
        class:active={mode === active}
        role="radio"
        aria-checked={mode === active}
        onclick={() => appLivesMode.set(gameId, mode)}
      >
        <Icon size={18} aria-hidden="true" />
        <span class="name">{t(`livesMode.${mode}`)}</span>
        <span class="count">{livesFor(mode, baseLives)}</span>
      </button>
    {/each}
  </div>
  <span class="desc">{t(`livesMode.${active}.desc`)}</span>
</div>

<style>
  .picker {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-3);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .title {
    font-family: var(--font-display);
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .options {
    display: flex;
    gap: var(--space-2);
  }
  .option {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: var(--space-2);
    border: 2px solid transparent;
    border-radius: var(--radius-md);
    background: var(--color-surface-2);
    color: var(--color-text-muted);
    cursor: pointer;
  }
  .option.active {
    border-color: var(--color-accent, #7c5cff);
    color: var(--color-text);
  }
  .name {
    font-size: var(--text-xs);
    font-weight: 700;
  }
  .count {
    font-size: 10px;
    color: var(--color-text-muted);
  }
  .desc {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
