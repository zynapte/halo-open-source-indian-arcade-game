<script lang="ts">
  import { ledCoord, NUM_LEDS } from './wheel-anim';

  interface Props {
    activeLedAngle: number;
    spinning: boolean;
    winningIndex: number | null;
  }

  let { activeLedAngle, spinning, winningIndex }: Props = $props();
</script>

<div class="led-ring" aria-hidden="true">
  <svg viewBox="0 0 240 240" class="led-svg">
    <defs>
      <radialGradient id="led-active" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFFFFF" />
        <stop offset="40%" stop-color="#FFE066" />
        <stop offset="100%" stop-color="#FFB800" stop-opacity="0.9" />
      </radialGradient>
      <filter id="led-soft" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="1.6" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id="led-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    {#each Array(NUM_LEDS) as _, i}
      {@const pos = ledCoord(i, NUM_LEDS)}
      {@const bulbAngle = i * (360 / NUM_LEDS)}
      {@const diff = Math.abs(((activeLedAngle - bulbAngle + 540) % 360) - 180)}
      {@const isLit = spinning ? diff < 38 : winningIndex !== null}
      <circle
        cx={pos.x}
        cy={pos.y}
        r={isLit ? 4.2 : 3}
        fill={isLit ? 'url(#led-active)' : '#FFD23F'}
        filter={isLit ? 'url(#led-glow)' : 'url(#led-soft)'}
        opacity={isLit ? 1 : 0.7}
        class:twinkle={!spinning && winningIndex === null}
        style:animation-delay="{(i % 2) * 0.7}s"
      />
    {/each}
  </svg>
</div>

<style>
  .led-ring {
    position: absolute;
    inset: -14px;
    pointer-events: none;
    z-index: 1;
  }

  .twinkle {
    animation: led-twinkle 1.4s ease-in-out infinite alternate;
    animation-play-state: var(--ambient, running);
  }

  @keyframes led-twinkle {
    from {
      opacity: 0.4;
    }
    to {
      opacity: 1;
    }
  }

  .led-svg {
    width: 100%;
    height: 100%;
    display: block;
  }
</style>
