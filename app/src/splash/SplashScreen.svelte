<script lang="ts">
  import { onMount } from 'svelte';
  import HaloLogo from '../launcher/HaloLogo.svelte';
  import { uiFx } from '../ui/feedback';
  import { t } from '../i18n';

  interface Props {
    ondone: () => void;
  }

  let { ondone }: Props = $props();
  let leaving = $state(false);
  const SHOW_MS = 2600;
  const FADE_MS = 450;

  function finish(): void {
    if (leaving) return;
    leaving = true;
    setTimeout(ondone, FADE_MS);
  }

  onMount(() => {
    uiFx.start();
    const timer = setTimeout(finish, SHOW_MS);
    return () => clearTimeout(timer);
  });
</script>

<div class="splash" class:leaving role="presentation" onclick={finish}>
  <div class="glow"></div>
  <div class="logo"><HaloLogo size={176} animated /></div>
  <p class="tag">{t('splash.tagline')}</p>
</div>

<style>
  .splash {
    position: absolute;
    inset: 0;
    z-index: 500;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    background:
      radial-gradient(circle at 50% 38%, #2a1b6e 0%, transparent 60%),
      radial-gradient(circle at 50% 100%, #3a2a0a 0%, transparent 55%), #09061b;
    transition: opacity 450ms var(--ease-out);
  }
  .splash.leaving {
    opacity: 0;
  }
  .glow {
    position: absolute;
    width: 320px;
    height: 320px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(231, 196, 106, 0.35), transparent 65%);
    filter: blur(30px);
    animation: splash-pulse 3s ease-in-out infinite;
    animation-play-state: var(--ambient);
  }
  .logo {
    position: relative;
    animation: splash-zoom 1.1s var(--ease-spring) both;
  }
  .tag {
    position: relative;
    margin: 0;
    font-size: var(--text-xs);
    letter-spacing: 0.4em;
    text-transform: uppercase;
    color: var(--color-text-muted);
    opacity: 0;
    animation: splash-fade 0.8s ease 1.8s forwards;
  }
  @keyframes splash-zoom {
    from {
      opacity: 0;
      transform: scale(0.4) rotate(-25deg);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  @keyframes splash-fade {
    to {
      opacity: 1;
    }
  }
  @keyframes splash-pulse {
    0%,
    100% {
      transform: scale(0.9);
      opacity: 0.7;
    }
    50% {
      transform: scale(1.15);
      opacity: 1;
    }
  }
</style>
