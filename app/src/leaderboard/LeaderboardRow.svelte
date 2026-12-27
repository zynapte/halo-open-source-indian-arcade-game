<script lang="ts">
  import { Avatar } from '@halo/ui';
  import { t } from '../i18n';

  interface Props {
    rank: number;
    avatar: string;
    nickname: string;
    /** The big number on the right (a score, or total XP). */
    value: string;
    /** A small line under the name (runs played, or when it was set). */
    detail?: string;
    mine?: boolean;
    /** How far the bar under the name reaches, 0 to 1 (0 hides it). */
    share?: number;
  }

  let { rank, avatar, nickname, value, detail = '', mine = false, share = 0 }: Props = $props();
  const podium = $derived(rank <= 3 ? `p${rank}` : '');
</script>

<li class="row" class:mine>
  <span class="rank {podium}">{rank}</span>
  <Avatar id={avatar} size={36} />
  <div class="who">
    <strong>{nickname}</strong>
    {#if mine}<span class="you">{t('leaderboard.you')}</span>{/if}
    {#if detail}<small>{detail}</small>{/if}
    {#if share > 0}<span class="bar"
        ><span class="fill" style:width="{Math.round(share * 100)}%"></span></span
      >{/if}
  </div>
  <span class="value">{value}</span>
</li>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-lg);
    background: var(--gradient-surface);
    box-shadow: var(--lift), var(--shadow-1);
    list-style: none;
  }

  .row.mine {
    background: color-mix(in srgb, var(--color-gold) 16%, var(--color-surface));
  }

  .rank {
    width: 28px;
    text-align: center;
    font-family: var(--font-display);
    font-weight: 800;
    color: var(--color-text-muted);
  }

  .p1 {
    color: #e7c46a;
  }

  .p2 {
    color: #c9ced8;
  }

  .p3 {
    color: #d08a52;
  }

  .who {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: var(--space-2);
  }

  strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .you {
    font-size: 10px;
    font-weight: 800;
    color: var(--color-gold);
    text-transform: uppercase;
  }

  small {
    flex-basis: 100%;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  .value {
    font-family: var(--font-display);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }

  .bar {
    flex-basis: 100%;
    height: 6px;
    margin-top: 6px;
    border-radius: 3px;
    background: rgba(0, 0, 0, 0.3);
    overflow: hidden;
  }

  .fill {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: var(--gradient-gold);
  }

  .row.mine .fill {
    background: var(--color-gold);
  }
</style>
