<script lang="ts">
  import { appGamification } from '../state/gamification.svelte';
  import { Icon } from '@halo/ui';
  import BadgeIcon from '../ui/BadgeIcon.svelte';
</script>

<div class="stats-card">
  <div class="stats-top">
    <div class="tier-badge" style:--tier-color={appGamification.tier.color}>
      <span class="icon"><BadgeIcon name={appGamification.tier.badge} size={24} /></span>
      <div class="tier-details">
        <span class="tier-title">Lv.{appGamification.playerLevel} {appGamification.tier.name}</span>
        <span class="sub-stat">{appGamification.totalXp.toLocaleString()} Total XP</span>
      </div>
    </div>
    <div class="achieve-pill">
      <Icon name="trophy" size={14} />
      <span>{appGamification.achievements.length} Badges</span>
    </div>
  </div>
  <div class="track">
    <div
      class="fill"
      style:width="{Math.round(appGamification.levelProgress.progress * 100)}%"
      style:--tier-color={appGamification.tier.color}
    ></div>
  </div>
</div>

<style>
  .stats-card {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .stats-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .tier-badge {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .tier-badge .icon {
    font-size: var(--text-2xl);
  }

  .tier-details {
    display: flex;
    flex-direction: column;
  }

  .tier-title {
    font-family: var(--font-display);
    font-size: var(--text-sm);
    font-weight: 700;
    color: var(--tier-color, var(--color-text));
  }

  .sub-stat {
    font-size: 11px;
    color: var(--color-text-muted);
  }

  .achieve-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: var(--color-surface-2);
    padding: 4px 8px;
    border-radius: var(--radius-full);
    font-size: 11px;
    font-weight: 600;
    color: var(--color-accent-2);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .track {
    width: 100%;
    height: 6px;
    background: var(--fill-2);
    border-radius: var(--radius-full);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    background: var(--tier-color, var(--color-primary));
    border-radius: var(--radius-full);
    transition: width 0.3s ease;
  }
</style>
