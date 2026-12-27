<script lang="ts">
  import { Avatar, Icon } from '@halo/ui';
  import type { Profile } from '@halo/game-sdk';
  import { t } from '../i18n';

  interface Props {
    profile: Profile;
    active: boolean;
    canDelete: boolean;
    onselect: () => void;
    onedit: (event: MouseEvent) => void;
    ondelete: (event: MouseEvent) => void;
  }

  let { profile, active, canDelete, onselect, onedit, ondelete }: Props = $props();
</script>

<div
  class="profile-card"
  class:active
  role="button"
  tabindex="0"
  onclick={onselect}
  onkeydown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onselect();
    }
  }}
>
  <div class="info">
    <Avatar id={profile.avatar} size={44} />
    <div class="details">
      <span class="nickname">{profile.nickname}</span>
      {#if active}
        <span class="active-badge">{t('profile.active')}</span>
      {/if}
    </div>
  </div>

  <div class="actions">
    <button type="button" class="icon-action" onclick={onedit} aria-label={t('profile.edit')}>
      <Icon name="edit" size={18} />
    </button>
    {#if canDelete}
      <button type="button" class="icon-action" onclick={ondelete} aria-label={t('profile.delete')}>
        <Icon name="trash" size={18} />
      </button>
    {/if}
  </div>
</div>

<style>
  .profile-card {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-3) var(--space-4);
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    transition: border-color var(--motion-fast);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .profile-card.active {
    background: var(--color-surface-2);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .info {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .details {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .nickname {
    font-weight: 600;
    color: var(--color-text);
  }
  .active-badge {
    font-size: 10px;
    font-weight: 700;
    color: var(--color-accent-2);
    text-transform: uppercase;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .icon-action {
    background: transparent;
    cursor: pointer;
    padding: var(--space-2);
    border-radius: var(--radius-sm);
    color: var(--color-text);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .icon-action:hover {
    background: var(--color-surface);
  }
</style>
