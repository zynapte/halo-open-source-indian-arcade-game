<script lang="ts">
  import { Button, Sheet } from '@halo/ui';
  import { offeredModes } from '@halo/game-sdk';
  import type { RegistryEntry } from '../registry';
  import { appGamification } from '../state/gamification.svelte';
  import { DEFAULT_THRESHOLDS, GAME_THRESHOLDS } from '@halo/game-utils';
  import Trophy from '@lucide/svelte/icons/trophy';
  import { nav } from '../state/nav.svelte';
  import { t } from '../i18n';
  import BadgeIcon from '../ui/BadgeIcon.svelte';
  import LivesModePicker from './LivesModePicker.svelte';
  import LevelPicker from './LevelPicker.svelte';
  import ScoreTargets from './ScoreTargets.svelte';
  import type { AppServices } from '../boot/create-services';

  interface Props {
    services: AppServices;
    entry: RegistryEntry | null;
    onclose: () => void;
    onpick: (modeId: string, level: number | null) => void;
  }

  let { services, entry, onclose, onpick }: Props = $props();

  let level = $state<number | null>(null);

  let mastery = $derived(entry ? appGamification.getMastery(entry.manifest.id) : null);
  let thresholds = $derived(
    entry ? (GAME_THRESHOLDS[entry.manifest.id] ?? DEFAULT_THRESHOLDS) : DEFAULT_THRESHOLDS,
  );
</script>

<Sheet open={entry !== null} title={entry?.manifest.name ?? t('launcher.pickMode')} {onclose}>
  <div class="sheet-content">
    {#if mastery}
      <div class="mastery-summary" style:--tier-color={mastery.color}>
        <div class="mastery-top">
          <div class="tier-info">
            <span class="badge"><BadgeIcon name={mastery.badge} size={18} /></span>
            <span class="tier-name">Level {mastery.level} · {mastery.title}</span>
          </div>
          <span class="stat-info">{mastery.plays} plays · Best: {mastery.bestScore}</span>
        </div>
        <div class="track">
          <div class="fill" style:width="{Math.round(mastery.progress * 100)}%"></div>
        </div>
      </div>
    {/if}

    {#if entry?.manifest.levels}
      <LevelPicker
        {services}
        gameId={entry.manifest.id}
        levels={entry.manifest.levels}
        onpick={(picked) => (level = picked)}
      />
    {:else}
      <ScoreTargets {thresholds} {mastery} />
    {/if}

    {#if entry?.manifest.lives}
      <LivesModePicker gameId={entry.manifest.id} baseLives={entry.manifest.lives.base} />
    {/if}

    <div class="modes">
      {#each entry ? offeredModes(entry.manifest) : [] as mode, index (mode.id)}
        <div class="mode-item">
          <Button
            variant={index === 0 ? 'primary' : 'secondary'}
            size="lg"
            onclick={() => onpick(mode.id, mode.id === entry?.manifest.levels?.mode ? level : null)}
          >
            {mode.name}
          </Button>
          {#if mode.description}
            <span class="mode-desc">{mode.description}</span>
          {/if}
        </div>
      {/each}
    </div>
    {#if entry}
      <Button
        variant="ghost"
        size="md"
        onclick={() => {
          const id = entry.manifest.id;
          onclose();
          nav.openLeaderboard(id);
        }}
      >
        <Trophy size={16} aria-hidden="true" />
        {t('leaderboard.title')}
      </Button>
    {/if}
  </div>
</Sheet>

<style>
  .sheet-content,
  .mastery-summary,
  .modes,
  .mode-item {
    display: flex;
    flex-direction: column;
  }
  .sheet-content {
    gap: var(--space-4);
  }
  .mastery-summary {
    background: var(--color-surface-2);
    border-radius: var(--radius-md);
    padding: var(--space-3);
    gap: var(--space-2);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .mastery-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: var(--text-xs);
  }
  .stat-info {
    font-size: 10px;
    color: var(--color-text-muted);
  }
  .tier-info {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-weight: 700;
    color: var(--tier-color, var(--color-text));
  }
  .track {
    width: 100%;
    height: 4px;
    background: var(--fill-2);
    border-radius: var(--radius-full);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--tier-color, var(--color-primary));
    border-radius: var(--radius-full);
  }
  .modes {
    gap: var(--space-3);
  }
  .mode-item {
    gap: var(--space-1);
  }
  .mode-desc {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    padding: 0 var(--space-1);
  }
</style>
