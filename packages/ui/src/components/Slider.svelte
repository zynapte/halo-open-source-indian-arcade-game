<script lang="ts">
  interface Props {
    label: string;
    value: number;
    min?: number;
    max?: number;
    step?: number;
    onchange: (value: number) => void;
  }

  let { label, value, min = 0, max = 1, step = 0.05, onchange }: Props = $props();
</script>

<div class="slider-row">
  <div class="header">
    <span class="label">{label}</span>
    <span class="value">{Math.round(value * 100)}%</span>
  </div>
  <input
    type="range"
    {min}
    {max}
    {step}
    {value}
    oninput={(e) => onchange(parseFloat((e.target as HTMLInputElement).value))}
  />
</div>

<style>
  .slider-row {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-height: 44px;
    justify-content: center;
  }

  .header {
    display: flex;
    justify-content: space-between;
    font-size: var(--text-sm);
  }

  .label {
    color: var(--color-text);
    font-weight: 500;
  }

  .value {
    color: var(--color-text-muted);
  }

  input[type='range'] {
    width: 100%;
    accent-color: var(--color-success);
    cursor: pointer;
    height: 6px;
    background: var(--color-surface-2);
    border-radius: var(--radius-full);
  }
</style>
