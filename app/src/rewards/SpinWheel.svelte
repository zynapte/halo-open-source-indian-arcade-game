<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { Button } from '@halo/ui';
  import type { SpinOutcome } from '../state/rewards.svelte';
  import { t } from '../i18n';
  import WheelDisc from './WheelDisc.svelte';
  import LedRing from './LedRing.svelte';
  import Pointer from './Pointer.svelte';
  import WheelResult from './WheelResult.svelte';
  import { ConfettiCanvas } from './confetti';
  import { WheelController } from './wheel-controller.svelte';

  interface Props {
    spins: number;
    /** Use a spin and say where the wheel should stop (null when there are none). */
    onspin: () => SpinOutcome | null;
  }

  let { spins, onspin }: Props = $props();

  let canvasEl: HTMLCanvasElement | null = null;
  const confetti = new ConfettiCanvas();

  const ctrl = new WheelController({
    onspin: () => onspin(),
    onWin: () => {
      if (canvasEl) confetti.burst(canvasEl);
    },
    onReset: () => confetti.stop(),
  });

  onMount(() => {
    return () => {
      ctrl.cleanup();
      confetti.stop();
    };
  });

  onDestroy(() => {
    ctrl.cleanup();
    confetti.stop();
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="wheel-area"
  class:is-spinning={ctrl.phase === 'spinning'}
  onclick={() => {
    if (ctrl.phase === 'spinning') ctrl.stop();
  }}
>
  <LedRing
    activeLedAngle={ctrl.activeLedAngle}
    spinning={ctrl.phase !== 'idle'}
    winningIndex={ctrl.winningIndex}
  />
  <Pointer pointerAngle={ctrl.pointerAngle} />
  <WheelDisc rotation={ctrl.rotation} winningIndex={ctrl.winningIndex} />
  <canvas bind:this={canvasEl} class="confetti-canvas" aria-hidden="true"></canvas>
  {#if ctrl.phase === 'spinning'}
    <div class="tap-overlay" aria-hidden="true">
      <span class="tap-pill">{t('rewards.stop')}</span>
    </div>
  {/if}
</div>

{#if ctrl.phase === 'idle'}
  <Button variant="primary" size="lg" disabled={spins <= 0} onclick={() => ctrl.spin()}>
    {spins > 0
      ? `${t('rewards.spin')} · ${t('rewards.spinsLeft', { n: spins })}`
      : t('rewards.noSpins')}
  </Button>
{:else if ctrl.phase === 'spinning'}
  <Button variant="danger" size="lg" onclick={() => ctrl.stop()}>
    {t('rewards.stop')}
  </Button>
{:else}
  <Button variant="secondary" size="lg" disabled loading>
    {t('rewards.stopping')}
  </Button>
{/if}

{#if ctrl.outcome}
  <WheelResult outcome={ctrl.outcome} />
{/if}

<style>
  .wheel-area {
    position: relative;
    width: min(320px, 82vw);
    aspect-ratio: 1;
    margin: var(--space-3) auto;
    filter: drop-shadow(0 14px 28px rgba(0, 0, 0, 0.45));
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .wheel-area.is-spinning {
    cursor: pointer;
  }

  .tap-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    z-index: 5;
  }

  .tap-pill {
    padding: 6px 18px;
    background: #dc2626;
    color: #ffffff;
    font-family: var(--font-display);
    font-size: var(--text-sm);
    font-weight: 800;
    letter-spacing: 0.1em;
    border-radius: 9999px;
    box-shadow:
      0 4px 18px rgba(220, 38, 38, 0.55),
      0 0 0 2px rgba(255, 255, 255, 0.6);
    animation: tap-pulse 1.1s ease-in-out infinite alternate;
  }

  @keyframes tap-pulse {
    from {
      transform: scale(0.94);
      opacity: 0.9;
    }
    to {
      transform: scale(1.06);
      opacity: 1;
    }
  }

  .confetti-canvas {
    position: absolute;
    inset: -20px;
    width: calc(100% + 40px);
    height: calc(100% + 40px);
    pointer-events: none;
    z-index: 6;
  }
</style>
