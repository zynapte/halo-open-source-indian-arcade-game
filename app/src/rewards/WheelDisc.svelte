<script lang="ts">
  import { WHEEL, type SpinReward } from '@halo/game-utils';
  import Coins from '@lucide/svelte/icons/coins';
  import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
  import Zap from '@lucide/svelte/icons/zap';
  import TrendingUp from '@lucide/svelte/icons/trending-up';
  import Snowflake from '@lucide/svelte/icons/snowflake';
  import { SLICE_DEG } from './wheel-anim';
  import { SEGMENT_COLORS } from './wheel-colors';
  import WheelDefs from './WheelDefs.svelte';

  interface Props {
    rotation: number;
    winningIndex: number | null;
  }

  let { rotation, winningIndex }: Props = $props();

  function wedge(i: number): string {
    const a0 = ((i * SLICE_DEG - 90) * Math.PI) / 180;
    const a1 = (((i + 1) * SLICE_DEG - 90) * Math.PI) / 180;
    const r = 96;
    const x0 = (120 + r * Math.cos(a0)).toFixed(2);
    const y0 = (120 + r * Math.sin(a0)).toFixed(2);
    const x1 = (120 + r * Math.cos(a1)).toFixed(2);
    const y1 = (120 + r * Math.sin(a1)).toFixed(2);
    return `M120 120 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`;
  }

  function pegCoord(i: number): { x: number; y: number } {
    const angle = ((i * SLICE_DEG - 90) * Math.PI) / 180;
    return { x: 120 + 94 * Math.cos(angle), y: 120 + 94 * Math.sin(angle) };
  }

  function glyph(reward: SpinReward): typeof Coins {
    if (reward.kind === 'coins') return Coins;
    if (reward.kind === 'life') return Gamepad2;
    if (reward.item === 'xp-boost') return Zap;
    return reward.item === 'coin-boost' ? TrendingUp : Snowflake;
  }

  const small = (reward: SpinReward): string =>
    reward.kind === 'coins' ? String(reward.amount) : reward.kind === 'life' ? '+1' : '';
</script>

<div class="wheel" style:transform="rotate({rotation}deg)">
  <svg viewBox="0 0 240 240" class="wheel-svg" aria-hidden="true">
    <WheelDefs />

    <!-- Purple outer rim with a gold inner bezel. -->
    <circle cx="120" cy="120" r="111" fill="none" stroke="#25126B" stroke-width="11" />
    <circle cx="120" cy="120" r="111" fill="none" stroke="url(#rim-purple)" stroke-width="8.5" />
    <circle
      cx="120"
      cy="120"
      r="107.4"
      fill="none"
      stroke="rgba(255,255,255,0.35)"
      stroke-width="1.2"
    />
    <circle cx="120" cy="120" r="102" fill="#151A2E" stroke="url(#bezel-gold)" stroke-width="4.5" />

    {#each WHEEL as _, i (i)}
      <path
        d={wedge(i)}
        fill="url(#slice-grad-{i % SEGMENT_COLORS.length})"
        stroke="#0F1424"
        stroke-width="1.8"
      />
    {/each}

    {#if winningIndex !== null}
      <path
        d={wedge(winningIndex)}
        fill="none"
        stroke="#FFD700"
        stroke-width="3.5"
        filter="url(#win-glow)"
        class="winner-wedge-glow"
      />
    {/if}

    {#each Array(WHEEL.length) as _, i}
      {@const peg = pegCoord(i)}
      <circle
        cx={peg.x}
        cy={peg.y}
        r="3.2"
        fill="url(#peg-grad)"
        stroke="#4A2F00"
        stroke-width="0.8"
      />
    {/each}

    <g>
      <circle cx="120" cy="120" r="26" fill="url(#hub-gold)" stroke="#5C3600" stroke-width="1.5" />
      <circle cx="120" cy="120" r="20" fill="url(#hub-plate)" stroke="#FFD700" stroke-width="1" />
      <circle cx="120" cy="120" r="14" fill="#0B0F19" />
      <polygon
        points="120,111 122.5,117.5 129,118 124,122 125.5,128.5 120,125 114.5,128.5 116,122 111,118 117.5,117.5"
        fill="#FFD700"
      />
    </g>
  </svg>

  {#each WHEEL as seg, i (seg.id)}
    {@const Glyph = glyph(seg.reward)}
    {@const isWin = winningIndex === i}
    <div
      class="label"
      class:is-win={isWin}
      style:transform="rotate({(i + 0.5) * SLICE_DEG}deg) translateY(-64px)"
    >
      <div class="upright" style:transform="rotate({-(rotation + (i + 0.5) * SLICE_DEG)}deg)">
        <Glyph size={18} aria-hidden="true" />
        {#if small(seg.reward)}<span class="label-text">{small(seg.reward)}</span>{/if}
      </div>
    </div>
  {/each}
</div>

<style>
  .wheel {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    transform-origin: 50% 50%;
    will-change: transform;
  }

  .wheel-svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  .label {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 44px;
    margin-left: -22px;
    margin-top: -14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    color: #ffffff;
    font-weight: 800;
    font-size: 11px;
    line-height: 1;
    transform-origin: 50% 14px;
    pointer-events: none;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.7));
    transition: transform 0.2s ease;
  }

  .label.is-win {
    color: #fffbdf;
    filter: drop-shadow(0 0 6px rgba(255, 215, 0, 0.9));
  }

  .upright {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    transform-origin: 50% 50%;
  }

  .label-text {
    font-family: var(--font-display);
    font-size: 11px;
    letter-spacing: 0.02em;
  }

  .winner-wedge-glow {
    animation: pulse-win 1.3s ease-in-out infinite;
  }

  @keyframes pulse-win {
    0%,
    100% {
      opacity: 0.75;
      stroke-width: 3px;
    }
    50% {
      opacity: 1;
      stroke-width: 4.5px;
    }
  }
</style>
