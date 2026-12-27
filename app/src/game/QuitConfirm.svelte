<script lang="ts">
  import { Button, Modal } from '@halo/ui';
  import { t } from '../i18n';

  interface Props {
    open: boolean;
    onclose: () => void;
    onquit: () => void;
  }

  let { open, onclose, onquit }: Props = $props();
</script>

<Modal {open} title={t('game.quit')} {onclose}>
  <p>{t('game.quitConfirm')}</p>
  {#snippet actions()}
    <Button variant="ghost" size="md" onclick={onclose}>{t('common.cancel')}</Button>
    <Button variant="danger" size="md" onclick={onquit}>{t('game.quit')}</Button>
  {/snippet}
</Modal>
