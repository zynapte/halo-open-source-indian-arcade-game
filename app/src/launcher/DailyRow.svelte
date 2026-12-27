<script lang="ts">
  import Star from '@lucide/svelte/icons/star';
  import Play from '@lucide/svelte/icons/play';
  import { t } from '../i18n';
  import { themeState } from '../boot/theme-state.svelte';

  interface Props {
    onplay: () => void;
  }

  let { onplay }: Props = $props();
  let bannerSrc = $derived(
    themeState.isLight ? '/banners/light/daily-challenge.svg' : '/banners/daily-challenge.svg',
  );
</script>

<button type="button" class="daily-card" onclick={onplay}>
  <img src={bannerSrc} alt="" class="banner-art" aria-hidden="true" />
  <div class="card-content">
    <div class="badge-row">
      <span class="seed-badge">
        <Star size={11} />
        <span>{t('launcher.todayTag')}</span>
      </span>
      <span class="ranked-pill">RANKED</span>
    </div>

    <div class="main-info">
      <h2 class="title">{t('launcher.daily')}</h2>
    </div>

    <div class="footer-row">
      <div class="action-btn">
        <span class="btn-label">{t('launcher.playNow')}</span>
        <span class="play-icon"><Play size={13} fill="currentColor" /></span>
      </div>
    </div>
  </div>
</button>

<style>
  .daily-card {
    font: inherit;
    color: inherit;
    text-align: left;
    width: 100%;
    cursor: pointer;
    position: relative;
    border-radius: var(--radius-lg);
    background: color-mix(in srgb, var(--color-gold) 14%, var(--color-surface));
    box-shadow: var(--lift), var(--shadow-1);
    overflow: hidden;
    padding: var(--space-2) var(--space-3);
    min-height: 72px;
    justify-content: center;
    transition:
      transform var(--motion-base) var(--ease-out),
      box-shadow var(--motion-base) var(--ease-out);
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
  }

  .daily-card:hover {
    transform: none;
  }

  .daily-card:active {
    transform: scale(0.985);
  }

  /* The artwork sits on the right and fades into the flat card; nothing is overlaid on it. */
  .banner-art {
    position: absolute;
    top: 0;
    right: 0;
    height: 100%;
    width: 55%;
    object-fit: cover;
    object-position: center;
    pointer-events: none;
  }

  .card-content {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-areas: 'badges play' 'info play';
    align-items: center;
    column-gap: var(--space-3);
    row-gap: 2px;
  }
  .badge-row {
    grid-area: badges;
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .main-info {
    grid-area: info;
    margin-top: 2px;
  }
  .footer-row {
    grid-area: play;
    display: flex;
    justify-content: flex-end;
  }
  .seed-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: rgba(255, 200, 87, 0.15);
    color: #ffd700;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    padding: 2px 8px;
    border-radius: var(--radius-full);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .ranked-pill {
    background: rgba(0, 229, 168, 0.15);
    color: #00e5a8;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.5px;
    padding: 2px 7px;
    border-radius: var(--radius-full);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-lg);
    font-weight: 700;
    color: #ffffff;
    letter-spacing: -0.2px;
  }

  .action-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: var(--gradient-gold);
    color: #4a2a00;
    font-size: 11px;
    font-weight: 900;
    letter-spacing: 0.5px;
    padding: 6px 14px;
    border-radius: var(--radius-full);
    transition: transform var(--motion-fast) var(--ease-out);
  }
  .play-icon {
    display: flex;
    align-items: center;
    animation: hs-nudge 1.4s ease-in-out infinite;
    animation-play-state: var(--ambient);
  }
  .daily-card:hover .action-btn {
    transform: scale(1.05);
  }
</style>
