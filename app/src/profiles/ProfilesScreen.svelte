<script lang="ts">
  import { nav } from '../state/nav.svelte';
  import { appProfile } from '../state/profile.svelte';
  import { IconButton, Button, Modal, Icon } from '@halo/ui';
  import ProfileEditor from './ProfileEditor.svelte';
  import ProfileRow from './ProfileRow.svelte';
  import PlayerStatsCard from './PlayerStatsCard.svelte';
  import { t } from '../i18n';
  import type { Profile } from '@halo/game-sdk';

  let showEditor = $state(false);
  let editingProfile = $state<Profile | null>(null);
  let profileToDelete = $state<Profile | null>(null);

  function openCreate(): void {
    editingProfile = null;
    showEditor = true;
  }

  function openEdit(p: Profile, e: MouseEvent): void {
    e.stopPropagation();
    editingProfile = p;
    showEditor = true;
  }

  function confirmDelete(p: Profile, e: MouseEvent): void {
    e.stopPropagation();
    profileToDelete = p;
  }

  async function handleSave(nick: string, avatar: string): Promise<void> {
    if (editingProfile) {
      await appProfile.update(editingProfile.id, nick, avatar);
    } else {
      await appProfile.create(nick, avatar);
    }
    showEditor = false;
  }

  async function handleDelete(): Promise<void> {
    if (profileToDelete) {
      await appProfile.remove(profileToDelete.id);
      profileToDelete = null;
    }
  }
</script>

<div class="profiles-screen">
  <header class="header">
    <IconButton label="Back" onclick={() => nav.back()}>
      <Icon name="arrow-left" />
    </IconButton>
    <h1>{t('profile.title')}</h1>
    <Button variant="primary" size="md" onclick={openCreate}>
      <Icon name="plus" size={18} />
      {t('profile.new')}
    </Button>
  </header>

  <main class="content">
    <PlayerStatsCard />

    <div class="profile-list">
      {#each appProfile.list as p (p.id)}
        <ProfileRow
          profile={p}
          active={p.id === appProfile.current.id}
          canDelete={appProfile.list.length > 1}
          onselect={() => appProfile.setActive(p.id)}
          onedit={(e) => openEdit(p, e)}
          ondelete={(e) => confirmDelete(p, e)}
        />
      {/each}
    </div>
  </main>

  <ProfileEditor
    open={showEditor}
    initialNickname={editingProfile?.nickname ?? ''}
    initialAvatar={editingProfile?.avatar ?? 'av-01'}
    onSave={handleSave}
    onClose={() => (showEditor = false)}
  />

  <Modal
    open={profileToDelete !== null}
    title={t('profile.delete')}
    onclose={() => (profileToDelete = null)}
  >
    <p>{t('profile.deleteConfirm')}</p>
    {#snippet actions()}
      <Button variant="ghost" size="md" onclick={() => (profileToDelete = null)}>
        {t('common.cancel')}
      </Button>
      <Button variant="danger" size="md" onclick={handleDelete}>
        {t('profile.delete')}
      </Button>
    {/snippet}
  </Modal>
</div>

<style>
  .profiles-screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: calc(var(--safe-top) + var(--space-4)) var(--gutter)
      calc(var(--safe-bottom) + var(--space-4));
    overflow-y: auto;
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-4);
  }

  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-xl);
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .profile-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
</style>
