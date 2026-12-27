<script lang="ts">
  import { Avatar } from '@halo/ui';
  import { appProfile } from '../state/profile.svelte';
  import { appGamification } from '../state/gamification.svelte';
  import { nav } from '../state/nav.svelte';
</script>

<button
  type="button"
  class="profile-chip"
  onclick={() => nav.goTo('profiles')}
  aria-label="Manage Profiles"
>
  <div class="avatar-wrap">
    <Avatar id={appProfile.current.avatar} size={36} />
    <span class="lvl-badge" style:--tier-color={appGamification.tier.color}>
      {appGamification.playerLevel}
    </span>
  </div>
</button>

<style>
  .profile-chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    background: var(--color-surface-2);
    border-radius: var(--radius-full);
    padding: 3px;
    cursor: pointer;
    transition: transform var(--motion-fast) var(--ease-out);
    box-shadow: var(--lift), var(--shadow-1);
  }

  :global([data-theme='light']) .profile-chip {
    background: rgba(255, 255, 255, 0.95);
  }

  .avatar-wrap {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .lvl-badge {
    position: absolute;
    bottom: -2px;
    right: -4px;
    background: var(--color-surface);
    color: var(--tier-color, var(--color-text));
    font-size: 9px;
    font-weight: 800;
    line-height: 1;
    padding: 2px 4px;
    border-radius: var(--radius-full);
    box-shadow: var(--lift), var(--shadow-1);
  }

  :global([data-theme='light']) .lvl-badge {
    color: color-mix(in srgb, var(--tier-color, var(--color-text)) 75%, #120d2b);
  }

  .profile-chip:active {
    transform: scale(0.96);
  }
</style>
