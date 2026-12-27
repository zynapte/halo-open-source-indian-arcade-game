<script lang="ts">
  import { t } from '../i18n';
  import LeaderboardRow from './LeaderboardRow.svelte';
  import Podium from './Podium.svelte';
  import { rankOf, share, type BoardLine } from './rows';

  interface Props {
    lines: BoardLine[];
    /** The viewer's row id (their profile on this device, their account online). */
    mineId: string;
    value: (line: BoardLine) => string;
    higherIsBetter: boolean;
  }

  let { lines, mineId, value, higherIsBetter }: Props = $props();

  const leader = $derived(lines[0]?.raw ?? 0);
  const rankNow = $derived(rankOf(lines, mineId));
  const podium = $derived(
    lines.slice(0, 3).map((line, i) => ({
      rank: i + 1,
      avatar: line.avatar,
      nickname: line.nickname,
      value: value(line),
      mine: line.id === mineId,
    })),
  );
</script>

{#if rankNow > 0}
  <p class="yours">
    <span class="tag">{t('leaderboard.you')}</span>
    <strong>#{rankNow}</strong>
    <span class="of">/ {lines.length}</span>
  </p>
{/if}

{#if lines.length > 0}
  <Podium places={podium} />
  <ul class="list">
    {#each lines.slice(3) as line, i (line.id)}
      <LeaderboardRow
        rank={i + 4}
        avatar={line.avatar}
        nickname={line.nickname}
        value={value(line)}
        detail={line.detail}
        share={share(line.raw, leader, higherIsBetter)}
        mine={line.id === mineId}
      />
    {/each}
  </ul>
{/if}

<style>
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .yours {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    background: color-mix(in srgb, var(--color-gold) 14%, var(--color-surface));
  }

  .yours .tag {
    font-size: 10px;
    font-weight: 800;
    color: var(--color-gold);
    text-transform: uppercase;
  }

  .yours strong {
    font-family: var(--font-display);
    font-size: var(--text-xl);
  }

  .yours .of {
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }
</style>
