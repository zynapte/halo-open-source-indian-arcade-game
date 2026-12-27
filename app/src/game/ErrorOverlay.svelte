<script lang="ts">
  import { OverlayCard, Button, Icon } from '@halo/ui';
  import { t } from '../i18n';

  interface Props {
    message?: string | null;
    onBack: () => void;
  }

  let { message, onBack }: Props = $props();
</script>

<OverlayCard align="center" raised>
  <div class="icon"><Icon name="alert" size={40} /></div>
  <h2 class="title">{t('game.errorTitle')}</h2>
  {#if message}
    <p class="msg">{message}</p>
  {/if}
  <Button variant="secondary" size="md" onclick={onBack}>
    {t('game.backToGames')}
  </Button>
</OverlayCard>

<style>
  .icon {
    font-size: 40px;
  }

  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-xl);
    color: var(--color-text);
  }

  .msg {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
