<script lang="ts">
  import { formatTrialLeft } from '@halo/game-utils';
  import Infinity from '@lucide/svelte/icons/infinity';
  import { appLives } from '../state/lives.svelte';
  import { t } from '../i18n';
</script>

{#if appLives.trialLeft > 0}
  <div class="trial">
    <Infinity size={18} aria-hidden="true" />
    <span>{t('lives.trial', { time: formatTrialLeft(appLives.trialLeft) })}</span>
  </div>
{/if}

<style>
  .trial {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: 6px 12px;
    border-radius: var(--radius-full);
    background: var(--gradient-surface);
    box-shadow: var(--lift), var(--shadow-1);
    color: var(--color-gold);
    font-size: var(--text-xs);
    font-weight: 700;
  }
</style>
