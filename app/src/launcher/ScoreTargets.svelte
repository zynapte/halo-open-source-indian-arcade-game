<script lang="ts">
  interface Props {
    thresholds: readonly number[];
    mastery: { level: number; bestScore: number } | null;
  }

  let { thresholds, mastery }: Props = $props();
</script>

<div class="level-ladder">
  <div class="ladder-header">
    <span class="ladder-title">LEVEL TARGETS</span>
    <span class="ladder-sub">Score to clear</span>
  </div>
  <div class="ladder-steps">
    {#each [1, 2, 3, 4, 5] as lvl (lvl)}
      {@const req = thresholds[lvl - 1] ?? 0}
      {@const reached = (mastery?.bestScore ?? 0) >= req}
      <div class="step-card" class:reached class:current={mastery?.level === lvl}>
        <span class="step-label">L{lvl}</span>
        <span class="step-target">{req.toLocaleString()}</span>
      </div>
    {/each}
  </div>
</div>

<style>
  .level-ladder {
    display: flex;
    flex-direction: column;
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-3);
    gap: var(--space-2);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .ladder-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: var(--text-xs);
  }
  .ladder-title {
    font-family: var(--font-display);
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.5px;
    color: var(--color-text-muted);
  }
  .ladder-sub,
  .step-target {
    font-size: 10px;
    color: var(--color-text-muted);
  }
  .ladder-steps {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 4px;
  }
  .step-card {
    background: var(--color-surface-2);
    border-radius: var(--radius-sm);
    padding: 4px 2px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    box-shadow: var(--lift), var(--shadow-1);
  }
  .step-card.reached {
    background: rgba(46, 229, 157, 0.08);
  }
  .step-label {
    font-size: 9px;
    font-weight: 800;
    color: var(--color-text);
  }
  .step-card.reached .step-label {
    color: var(--color-success);
  }
</style>
