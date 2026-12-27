<script lang="ts">
  import Trophy from '@lucide/svelte/icons/trophy';
  import type { SpinOutcome } from '../state/rewards.svelte';
  import { t } from '../i18n';
  import { rewardText } from './reward-text';

  interface Props {
    outcome: SpinOutcome;
  }

  let { outcome }: Props = $props();
</script>

<div class="result" role="status">
  <div class="won-header">
    <Trophy size={14} class="won-icon" aria-hidden="true" />
    <span class="won">{t('rewards.won')}</span>
  </div>
  <strong>{rewardText(outcome.reward)}</strong>
  {#if outcome.converted}<small>{t('rewards.converted', { n: outcome.converted })}</small>{/if}
</div>

<style>
  .result {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    background: color-mix(in srgb, var(--color-gold) 16%, var(--color-surface));
    color: var(--color-text);
    animation: pop-in 0.35s cubic-bezier(0.18, 0.89, 0.32, 1.28);
  }

  @keyframes pop-in {
    from {
      opacity: 0;
      transform: scale(0.92) translateY(6px);
    }
    to {
      transform: scale(1) translateY(0);
    }
  }

  .won-header {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  :global(.won-icon) {
    color: var(--color-gold);
  }

  .won {
    font-size: var(--text-xs);
    font-weight: 700;
    color: var(--color-gold);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  strong {
    font-family: var(--font-display);
    font-size: var(--text-lg);
    color: var(--color-gold);
  }

  small {
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }
</style>
