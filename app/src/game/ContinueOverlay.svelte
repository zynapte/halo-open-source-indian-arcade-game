<script lang="ts">
  import { OverlayCard, Button } from '@halo/ui';
  import { t } from '../i18n';

  interface Props {
    onContinue: () => void;
    onNewRun: () => void;
    highlightNewRun?: boolean;
    savedModeName?: string;
    targetModeName?: string;
  }

  let {
    onContinue,
    onNewRun,
    highlightNewRun = false,
    savedModeName,
    targetModeName,
  }: Props = $props();
</script>

<OverlayCard title={`${t('game.newRun')}?`}>
  {#if highlightNewRun && savedModeName && targetModeName}
    <p class="mode-notice">
      You chose <strong>{targetModeName}</strong>, but have an unfinished
      <strong>{savedModeName}</strong> game.
    </p>
  {/if}
  <Button variant="primary" size="lg" onclick={onNewRun}>
    {targetModeName && highlightNewRun
      ? `${t('game.newRun')} (${targetModeName})`
      : t('game.newRun')}
  </Button>
  <button type="button" class="continue" onclick={onContinue}>
    {savedModeName && highlightNewRun
      ? `${t('game.continue')} (${savedModeName})`
      : t('game.continue')}
  </button>
</OverlayCard>

<style>
  .mode-notice {
    margin: 0;
    font-size: var(--text-sm, 13px);
    color: var(--color-text-muted);
    line-height: 1.4;
  }
  .mode-notice strong {
    color: var(--color-text);
  }
  .continue {
    align-self: center;
    padding: var(--space-2) var(--space-3);
    font: inherit;
    font-size: var(--text-sm, 13px);
    color: var(--color-text-muted);
    background: none;
    border: 0;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  .continue:active {
    color: var(--color-text);
  }
</style>
