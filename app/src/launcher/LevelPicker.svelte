<script lang="ts">
  import { ChipRow } from '@halo/ui';
  import { CampaignProgress } from '@halo/game-utils';
  import type { GameManifest } from '@halo/game-sdk';
  import type { AppServices } from '../boot/create-services';
  import { t } from '../i18n';

  interface Props {
    services: AppServices;
    gameId: string;
    levels: NonNullable<GameManifest['levels']>;
    /** Called with the chosen level, or null while saved progress is still loading. */
    onpick: (level: number | null) => void;
  }

  let { services, gameId, levels, onpick }: Props = $props();

  /** The newest unlocked level: the first one not cleared yet. */
  let unlocked = $state(0);
  let selected = $state(1);

  $effect(() => {
    const progress = new CampaignProgress(
      services.storageFactory(gameId),
      levels.progressKey,
      levels.count ?? Number.POSITIVE_INFINITY,
    );
    unlocked = 0;
    onpick(null);
    void progress.load().then(() => {
      unlocked = progress.startLevel;
      select(unlocked);
    });
  });

  function select(level: number): void {
    selected = level;
    onpick(level);
  }

  const items = $derived(
    Array.from({ length: unlocked }, (_, i) => ({ id: String(i + 1), label: String(i + 1) })),
  );
</script>

{#if unlocked > 0}
  <section>
    <h3>{t('launcher.chooseLevel')}</h3>
    <ChipRow {items} value={String(selected)} kind="shelf" onpick={(id) => select(Number(id))} />
  </section>
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  h3 {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
