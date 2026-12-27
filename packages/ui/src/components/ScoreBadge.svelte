<script lang="ts">
  interface Props {
    label: string;
    value: number | string;
    accent?: string;
  }

  let { label, value, accent }: Props = $props();
</script>

<div class="score-badge" style:--badge-accent={accent || 'var(--color-accent)'}>
  <span class="label">{label}</span>
  <span class="value">{typeof value === 'number' ? value.toLocaleString() : value}</span>
</div>

<style>
  .score-badge {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    background: var(--gradient-surface);
    border-radius: var(--radius-sm);
    padding: var(--space-2) var(--space-3);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .label {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .value {
    font-size: var(--text-lg);
    font-family: var(--font-display);
    font-weight: 700;
    color: var(--badge-accent);
  }
</style>
