<script lang="ts">
  // The one committed logo source; `pnpm icons` renders every other icon from it.
  import logoUrl from '../../../app-icon.svg?url';

  interface Props {
    size?: number;
    class?: string;
    /** Play the intro: the logo pops in, then breathes. */
    animated?: boolean;
  }

  let { size = 20, class: className = '', animated = false }: Props = $props();
</script>

<img
  class="halo-logo {className}"
  class:animated
  src={logoUrl}
  width={size}
  height={size}
  alt="Nukkad Arcade"
  draggable="false"
/>

<style>
  .halo-logo {
    display: inline-block;
    vertical-align: middle;
    flex-shrink: 0;
    filter: drop-shadow(0 0 6px rgba(124, 92, 255, 0.45));
  }
  .animated {
    animation:
      logo-pop 0.6s var(--ease-spring) both,
      logo-breathe 3s ease-in-out 1s infinite;
    animation-play-state: running, var(--ambient);
  }
  @keyframes logo-pop {
    from {
      opacity: 0;
      transform: scale(0.6);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  @keyframes logo-breathe {
    0%,
    100% {
      filter: drop-shadow(0 0 8px rgba(124, 92, 255, 0.5));
    }
    50% {
      filter: drop-shadow(0 0 22px rgba(255, 196, 80, 0.6));
    }
  }
</style>
