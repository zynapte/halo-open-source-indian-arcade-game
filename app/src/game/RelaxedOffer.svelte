<script lang="ts">
  import { Button, Modal } from '@halo/ui';
  import { appLivesMode } from '../state/lives-mode.svelte';
  import { t } from '../i18n';

  interface Props {
    gameId: string;
    /** The level the player keeps failing, or null when there is no offer. */
    level: number | null;
    onclose: () => void;
  }

  let { gameId, level, onclose }: Props = $props();

  function decline(): void {
    if (level !== null) appLivesMode.declineRelaxed(gameId, level);
    onclose();
  }

  function accept(): void {
    appLivesMode.acceptRelaxed(gameId);
    onclose();
  }
</script>

<Modal open={level !== null} title={t('livesMode.offerTitle')} onclose={decline}>
  <p>{t('livesMode.offerBody')}</p>
  {#snippet actions()}
    <Button variant="ghost" size="md" onclick={decline}>{t('livesMode.offerDecline')}</Button>
    <Button variant="primary" size="md" onclick={accept}>{t('livesMode.offerAccept')}</Button>
  {/snippet}
</Modal>
