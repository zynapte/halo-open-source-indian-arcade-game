<script lang="ts">
  import { Sheet, Button, Avatar } from '@halo/ui';
  import { t } from '../i18n';

  interface Props {
    open: boolean;
    initialNickname?: string;
    initialAvatar?: string;
    onSave: (nickname: string, avatar: string) => void;
    onClose: () => void;
  }

  let { open, initialNickname = '', initialAvatar = 'av-01', onSave, onClose }: Props = $props();

  let nickname = $state('');
  let selectedAvatar = $state('av-01');

  $effect(() => {
    if (open) {
      nickname = initialNickname;
      selectedAvatar = initialAvatar;
    }
  });

  const AVATARS = [
    'av-01',
    'av-02',
    'av-03',
    'av-04',
    'av-05',
    'av-06',
    'av-07',
    'av-08',
    'av-09',
    'av-10',
    'av-11',
    'av-12',
  ];

  function handleSubmit(): void {
    const trimmed = nickname.trim();
    if (trimmed.length >= 1 && trimmed.length <= 20) {
      onSave(trimmed, selectedAvatar);
      onClose();
    }
  }
</script>

<Sheet {open} title={t('profile.new')} onclose={onClose}>
  <div class="editor-content">
    <div class="field">
      <label for="nickname-input">{t('profile.nickname')}</label>
      <input
        id="nickname-input"
        type="text"
        maxlength="20"
        bind:value={nickname}
        placeholder="Enter nickname"
      />
    </div>

    <div class="field">
      <span class="field-label">{t('profile.chooseAvatar')}</span>
      <div class="avatar-grid">
        {#each AVATARS as avId}
          <button
            type="button"
            class="avatar-option"
            class:selected={selectedAvatar === avId}
            onclick={() => (selectedAvatar = avId)}
          >
            <Avatar id={avId} size={48} />
          </button>
        {/each}
      </div>
    </div>

    <div class="actions">
      <Button variant="secondary" size="md" onclick={onClose}>
        {t('profile.cancel')}
      </Button>
      <Button
        variant="primary"
        size="md"
        disabled={nickname.trim().length === 0}
        onclick={handleSubmit}
      >
        {t('profile.save')}
      </Button>
    </div>
  </div>
</Sheet>

<style>
  .editor-content {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  label,
  .field-label {
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-text-muted);
  }

  input {
    background: var(--color-surface-2);
    border-radius: var(--radius-sm);
    padding: var(--space-3);
    color: var(--color-text);
    font-size: var(--text-md);
    font-family: var(--font-ui);
    outline: none;
    box-shadow: var(--lift), var(--shadow-1);
  }

  .avatar-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: var(--space-3);
    justify-items: center;
  }

  .avatar-option {
    background: transparent;
    border-radius: 50%;
    padding: 2px;
    cursor: pointer;
    transition: transform var(--motion-fast) var(--ease-spring);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .avatar-option.selected {
    transform: scale(1.1);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-3);
    margin-top: var(--space-2);
  }
</style>
