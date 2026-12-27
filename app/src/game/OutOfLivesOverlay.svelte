<script lang="ts">
  import { OverlayCard, Button } from '@halo/ui';
  import { formatCountdown, maxAdLives } from '@halo/game-utils';
  import { appLives } from '../state/lives.svelte';
  import { adService } from '../ads/ad-service';
  import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
  import { uiFx } from '../ui/feedback';
  import Coins from '@lucide/svelte/icons/coins';
  import { SHOP_ITEMS } from '@halo/game-utils';
  import { appCoins } from '../state/coins.svelte';
  import { track } from '../telemetry/analytics';
  import { canNotify } from '../telemetry/native';
  import { setLifeAlerts } from '../telemetry/permissions';
  import { appSettings } from '../state/settings.svelte';
  import { t } from '../i18n';

  interface Props {
    gameId: string;
    /** Called after lives were granted so the caller can start the pending run. */
    ongranted: () => void;
    onhome: () => void;
  }

  let { gameId, ongranted, onhome }: Props = $props();
  import { onDestroy } from 'svelte';
  let busy = $state(false);
  /** The last tap found no ad to show (none loaded, closed early, or the weekly cap was reached). */
  let noAd = $state(false);
  let grantTimer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(grantTimer));
  let won = $state<{ lives: number; lucky: boolean } | null>(null);
  const view = $derived(appLives.view(gameId));

  const lifeCost = SHOP_ITEMS.find((item) => item.id === 'life')?.cost ?? 30;
  const canBuy = $derived(appCoins.canAfford(lifeCost));

  /** Spend coins on one life instead of watching an ad. */
  function buyLife(): void {
    if (!appCoins.purchase('life', gameId).ok) return;
    const lives = appLives.view(gameId).lives;
    won = { lives, lucky: false };
    uiFx.success();
    grantTimer = setTimeout(ongranted, 1400);
  }

  async function watch(): Promise<void> {
    if (busy) return;
    busy = true;
    noAd = false;
    try {
      if (await adService.showRewarded()) {
        track('ad_reward', { game_id: gameId });
        const grant = appLives.grantAd(gameId);
        won = { lives: grant.lives, lucky: grant.lucky };
        uiFx.success();
        grantTimer = setTimeout(ongranted, 1400);
      } else {
        noAd = true;
      }
    } finally {
      busy = false;
    }
  }
</script>

<OverlayCard align="center" gap={3} raised>
  {#if won}
    <div class="big">
      <Gamepad2 size={28} aria-hidden="true" />
      {t('lives.won', { n: won.lives })}
    </div>
    {#if won.lucky}<p class="lucky">{t('lives.lucky')}</p>{/if}
  {:else}
    <h2>{t('lives.outTitle')}</h2>
    <p class="sub">
      {t('lives.outBody', {
        time: view.nextInMs !== null ? formatCountdown(view.nextInMs) : '--',
      })}
    </p>
    {#if adService.available}
      <Button variant="primary" size="lg" onclick={watch} disabled={busy}>
        {t('lives.watchAd')}
      </Button>
    {/if}
    <Button
      variant={adService.available ? 'secondary' : 'primary'}
      size="md"
      onclick={buyLife}
      disabled={!canBuy}
    >
      <Coins size={16} aria-hidden="true" />
      {t('lives.buyLife', { n: lifeCost })}
    </Button>
    {#if canNotify() && !appSettings.current.notify_lives}
      <Button variant="ghost" size="md" onclick={() => void setLifeAlerts(true)}>
        {t('lives.notifyMe')}
      </Button>
    {/if}
    {#if noAd}<p class="hint warn">{t('lives.noAd')}</p>{/if}
    {#if adService.available}
      <p class="hint">{t('lives.upTo', { n: maxAdLives(appLives.streak) })}</p>
    {/if}
    <Button variant="ghost" size="md" onclick={onhome}>{t('game.home')}</Button>
  {/if}
</OverlayCard>

<style>
  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-2xl);
  }
  .sub,
  .hint {
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }
  .hint {
    font-size: var(--text-xs);
  }
  .warn {
    color: var(--color-gold);
  }
  .big {
    font-family: var(--font-display);
    font-size: var(--text-2xl);
    color: var(--color-danger);
  }
  .lucky {
    margin: 0;
    color: var(--color-gold);
    font-weight: 800;
  }
</style>
