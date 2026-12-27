<script lang="ts">
  import { SEGMENT_COLORS } from './wheel-colors';
</script>

<defs>
  {#each SEGMENT_COLORS as color, idx}
    <radialGradient id="slice-grad-{idx}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color={color.from} />
      <stop offset="100%" stop-color={color.to} />
    </radialGradient>
  {/each}
  <linearGradient id="bezel-gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#FFEFA8" />
    <stop offset="35%" stop-color="#FFB800" />
    <stop offset="70%" stop-color="#D48800" />
    <stop offset="100%" stop-color="#7A4800" />
  </linearGradient>
  <radialGradient id="hub-gold" cx="40%" cy="35%" r="65%">
    <stop offset="0%" stop-color="#FFF9DB" />
    <stop offset="45%" stop-color="#FFC107" />
    <stop offset="85%" stop-color="#B27500" />
    <stop offset="100%" stop-color="#5C3600" />
  </radialGradient>
  <radialGradient id="hub-plate" cx="50%" cy="40%" r="60%">
    <stop offset="0%" stop-color="#2D3748" />
    <stop offset="100%" stop-color="#111827" />
  </radialGradient>
  <linearGradient id="rim-purple" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#B79CFF" />
    <stop offset="45%" stop-color="#7C4DFF" />
    <stop offset="100%" stop-color="#3B1D9E" />
  </linearGradient>
  <radialGradient id="peg-grad" cx="35%" cy="35%" r="65%">
    <stop offset="0%" stop-color="#FFFFFF" />
    <stop offset="45%" stop-color="#FFD700" />
    <stop offset="100%" stop-color="#805000" />
  </radialGradient>
  <filter id="win-glow" x="-20%" y="-20%" width="140%" height="140%">
    <feGaussianBlur stdDeviation="3.5" result="blur" />
    <feMerge>
      <feMergeNode in="blur" />
      <feMergeNode in="SourceGraphic" />
    </feMerge>
  </filter>
</defs>
