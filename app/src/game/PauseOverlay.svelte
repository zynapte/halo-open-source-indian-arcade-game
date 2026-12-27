<script lang="ts">
  import { OverlayCard, Button, Sheet } from '@halo/ui';
  import QuickSettings from './QuickSettings.svelte';
  import { t } from '../i18n';

  interface Props {
    onResume: () => void;
    onRestart: () => void;
    onQuit: () => void;
    onSettingsToggle: (open: boolean) => void;
    settingsOpen: boolean;
  }

  let { onResume, onRestart, onQuit, onSettingsToggle, settingsOpen }: Props = $props();
</script>

<OverlayCard title={t('game.paused')} gap={5}>
  <div class="actions">
    <Button variant="primary" size="lg" onclick={onResume}>
      {t('game.resume')}
    </Button>
    <Button variant="secondary" size="md" onclick={onRestart}>
      {t('game.restart')}
    </Button>
    <Button variant="secondary" size="md" onclick={() => onSettingsToggle(true)}>
      {t('game.settings')}
    </Button>
    <Button variant="ghost" size="md" onclick={onQuit}>
      {t('game.quit')}
    </Button>
  </div>
  {#snippet extra()}
    <Sheet open={settingsOpen} title={t('settings.title')} onclose={() => onSettingsToggle(false)}>
      <QuickSettings />
    </Sheet>
  {/snippet}
</OverlayCard>

<style>
  .actions {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
</style>
