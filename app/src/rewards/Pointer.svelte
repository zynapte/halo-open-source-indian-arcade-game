<script lang="ts">
  interface Props {
    pointerAngle: number;
  }
  let { pointerAngle }: Props = $props();
</script>

<div class="pointer-assembly" style:transform="rotate({pointerAngle}deg)" aria-hidden="true">
  <svg viewBox="0 0 28 36" class="pointer-svg">
    <defs>
      <linearGradient id="needle-grad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#FFD700" />
        <stop offset="50%" stop-color="#FFF3B0" />
        <stop offset="100%" stop-color="#D49400" />
      </linearGradient>
      <radialGradient id="pivot-grad" cx="40%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#FFFFFF" />
        <stop offset="50%" stop-color="#FFD700" />
        <stop offset="100%" stop-color="#8A5800" />
      </radialGradient>
      <filter id="pointer-drop" x="-25%" y="-25%" width="150%" height="150%">
        <feDropShadow
          dx="0"
          dy="2.5"
          stdDeviation="2.5"
          flood-color="#000000"
          flood-opacity="0.6"
        />
      </filter>
    </defs>
    <g filter="url(#pointer-drop)">
      <polygon
        points="14,34 5,8 23,8"
        fill="url(#needle-grad)"
        stroke="#663E00"
        stroke-width="1.2"
        stroke-linejoin="round"
      />
      <line
        x1="14"
        y1="8"
        x2="14"
        y2="30"
        stroke="#FFFFFF"
        stroke-width="1"
        stroke-linecap="round"
        opacity="0.8"
      />
      <circle cx="14" cy="8" r="7" fill="url(#pivot-grad)" stroke="#663E00" stroke-width="1.4" />
      <circle cx="14" cy="8" r="3" fill="#FFFFFF" opacity="0.75" />
    </g>
  </svg>
</div>

<style>
  .pointer-assembly {
    position: absolute;
    left: 50%;
    top: -12px;
    width: 28px;
    height: 36px;
    margin-left: -14px;
    transform-origin: 14px 8px;
    z-index: 5;
    pointer-events: none;
    will-change: transform;
  }

  .pointer-svg {
    width: 100%;
    height: 100%;
    display: block;
  }
</style>
