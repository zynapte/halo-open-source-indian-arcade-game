<script lang="ts">
  import { IconButton, Icon, toast } from '@halo/ui';
  import { SHOP_ITEMS, BOOST_RUNS, isPack, type ShopItem, type ShopItemId } from '@halo/game-utils';
  import Coins from '@lucide/svelte/icons/coins';
  import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
  import Infinity from '@lucide/svelte/icons/infinity';
  import Zap from '@lucide/svelte/icons/zap';
  import TrendingUp from '@lucide/svelte/icons/trending-up';
  import Snowflake from '@lucide/svelte/icons/snowflake';
  import Plus from '@lucide/svelte/icons/plus';
  import { appCoins } from '../state/coins.svelte';
  import { appLives } from '../state/lives.svelte';
  import { nav } from '../state/nav.svelte';
  import { uiFx } from '../ui/feedback';
  import { t } from '../i18n';
  import { formatDuration, formatLeft } from './duration';
  import ShopItemRow from './ShopItemRow.svelte';

  const ICONS = {
    life: Plus,
    refill: Gamepad2,
    'xp-boost': Zap,
    'coin-boost': TrendingUp,
    'streak-freeze': Snowflake,
  };
  const KEYS: Record<string, { name: string; desc: string }> = {
    life: { name: 'shop.life', desc: 'shop.lifeDesc' },
    refill: { name: 'shop.refill', desc: 'shop.refillDesc' },
    'xp-boost': { name: 'shop.xp', desc: 'shop.xpDesc' },
    'coin-boost': { name: 'shop.coin', desc: 'shop.coinDesc' },
    'streak-freeze': { name: 'shop.freeze', desc: 'shop.freezeDesc' },
  };

  const goods = SHOP_ITEMS.filter((item) => !isPack(item.id));
  const packs = SHOP_ITEMS.filter((item) => isPack(item.id));

  /** What the player holds of a stockable item, or null for items that are used up at once. */
  function owned(id: ShopItemId): number | null {
    if (id === 'streak-freeze') return appCoins.freezes;
    if (id === 'xp-boost') return appCoins.xpBoostRuns;
    if (id === 'coin-boost') return appCoins.coinBoostRuns;
    return null;
  }

  function buy(item: ShopItem): void {
    const result = appCoins.purchase(item.id);
    if (result.ok) {
      uiFx.success();
      toast.show(t('shop.bought'));
      return;
    }
    uiFx.error();
    toast.show(result.reason === 'poor' ? t('shop.notEnough') : t('shop.full'));
  }
</script>

<div class="shop-screen">
  <header class="header">
    <IconButton label="Back" onclick={() => nav.back()}><Icon name="arrow-left" /></IconButton>
    <h1>{t('shop.title')}</h1>
    <div class="spacer"></div>
  </header>

  <section class="balance">
    <Coins size={28} aria-hidden="true" />
    <span class="amount">{appCoins.balance.toLocaleString()}</span>
    <span class="label">{t('coins.title')}</span>
  </section>

  <p class="earn">{t('shop.earnHint')}</p>

  {#if appLives.packLeft > 0}
    <p class="active">
      <Infinity size={16} aria-hidden="true" />
      {t('shop.packLeft', { time: formatLeft(appLives.packLeft) })}
    </p>
  {/if}

  <h2 class="section">{t('shop.boosts')}</h2>
  <ul class="items">
    {#each goods as item (item.id)}
      {@const have = owned(item.id)}
      <ShopItemRow
        glyph={ICONS[item.id as keyof typeof ICONS]}
        name={t(KEYS[item.id]!.name)}
        desc={t(KEYS[item.id]!.desc, { n: BOOST_RUNS })}
        owned={have === null ? null : t('shop.owned', { n: have })}
        cost={item.cost}
        affordable={appCoins.canAfford(item.cost)}
        onbuy={() => buy(item)}
      />
    {/each}
  </ul>

  <h2 class="section">{t('shop.packs')}</h2>
  <ul class="items">
    {#each packs as item (item.id)}
      <ShopItemRow
        glyph={Infinity}
        name={t('shop.pack', { time: formatDuration(item.packMs ?? 0) })}
        desc={t('shop.packDesc')}
        cost={item.cost}
        affordable={appCoins.canAfford(item.cost)}
        onbuy={() => buy(item)}
      />
    {/each}
  </ul>
</div>

<style>
  .shop-screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: calc(var(--safe-top) + var(--space-4)) var(--gutter)
      calc(var(--safe-bottom) + var(--space-4));
    overflow-y: auto;
    box-sizing: border-box;
    background: var(--color-bg);
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-lg);
  }

  .spacer {
    width: 44px;
  }

  .balance {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-5);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--lift), var(--shadow-1);
    color: var(--color-gold);
  }

  .amount {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 800;
    color: var(--color-text);
  }

  .label {
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }

  .earn {
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }

  .items {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .section {
    margin: var(--space-2) 0 0;
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .active {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-3);
    border-radius: var(--radius-md);
    background: color-mix(in srgb, var(--color-gold) 14%, var(--color-surface));
    font-weight: 700;
    font-size: var(--text-sm);
  }
</style>
