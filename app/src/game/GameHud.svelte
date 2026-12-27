<script lang="ts">
  import { IconButton, Icon } from '@halo/ui';
  import type { InRunLevel } from '@halo/game-utils';
  import LivesChip from './LivesChip.svelte';
  import { t } from '../i18n';
  import BadgeIcon from '../ui/BadgeIcon.svelte';

  interface Props {
    score: number;
    inRunLevel: InRunLevel;
    showToast: boolean;
    onpause: () => void;
    gameId: string;
  }

  let { score, inRunLevel, showToast, onpause, gameId }: Props = $props();
</script>

<div class="hud">
  <div class="hud-score-box">
    <div class="live-score" aria-live="off">{score}</div>
    <div
      class="hud-level-pill"
      style:--tier-color={inRunLevel.color}
      title="Level {inRunLevel.level}: {inRunLevel.title}"
    >
      <span class="lvl-badge">L{inRunLevel.level}</span>
      <div class="mini-track">
        <div class="mini-fill" style:width="{Math.round(inRunLevel.progress * 100)}%"></div>
      </div>
    </div>
  </div>
  <LivesChip {gameId} />
  <IconButton label={t('game.pause')} onclick={onpause}><Icon name="pause" /></IconButton>
</div>

{#if showToast}
  <div class="level-toast" style:--tier-color={inRunLevel.color}>
    <span class="toast-badge"><BadgeIcon name={inRunLevel.badge} size={18} /></span>
    <span class="toast-text">LEVEL {inRunLevel.level} REACHED!</span>
  </div>
{/if}

<style>
  .hud {
    position: absolute;
    top: var(--safe-top);
    left: 0;
    right: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--space-3) var(--space-4);
    z-index: 40;
    pointer-events: none;
  }
  .hud :global(button) {
    pointer-events: auto;
  }
  .live-score {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 700;
    color: var(--color-text);
  }
  .hud-score-box {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .hud-level-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: var(--glass-bg);
    padding: 2px 6px;
    border-radius: var(--radius-full);
    backdrop-filter: blur(8px);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .lvl-badge {
    font-size: 10px;
    font-weight: 800;
    color: var(--tier-color, var(--color-text));
  }
  .mini-track {
    width: 24px;
    height: 4px;
    background: var(--fill-2);
    border-radius: var(--radius-full);
    overflow: hidden;
  }
  .mini-fill {
    height: 100%;
    background: var(--tier-color, var(--color-accent-2));
    border-radius: var(--radius-full);
    transition: width 0.2s ease;
  }
  .level-toast {
    position: absolute;
    top: calc(var(--safe-top) + 60px);
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 6px;
    background: var(--glass-bg);
    padding: 6px 14px;
    border-radius: var(--radius-full);
    box-shadow: var(--lift), var(--shadow-2);
    z-index: 50;
    pointer-events: none;
    animation: toastPop 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }
  .toast-badge {
    font-size: 14px;
  }
  .toast-text {
    font-family: var(--font-display);
    font-size: var(--text-xs);
    font-weight: 800;
    color: var(--tier-color, var(--color-text));
    letter-spacing: 0.5px;
  }
  @keyframes toastPop {
    from {
      opacity: 0;
      transform: translate(-50%, -10px) scale(0.9);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0) scale(1);
    }
  }
</style>
