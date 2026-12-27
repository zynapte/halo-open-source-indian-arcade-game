<script lang="ts">
  interface Props {
    label: string;
    checked: boolean;
    onchange: (checked: boolean) => void;
  }

  let { label, checked, onchange }: Props = $props();
</script>

<label class="toggle-row">
  <span class="label">{label}</span>
  <button
    type="button"
    role="switch"
    aria-label={label}
    aria-checked={checked}
    class="switch"
    class:checked
    onclick={() => onchange(!checked)}
  >
    <span class="thumb"></span>
  </button>
</label>

<style>
  .toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    cursor: pointer;
    user-select: none;
  }

  .label {
    font-size: var(--text-md);
    color: var(--color-text);
    font-weight: 500;
  }

  .switch {
    width: 50px;
    height: 30px;
    background: var(--color-surface-2);
    border-radius: var(--radius-full);
    position: relative;
    cursor: pointer;
    transition: background var(--motion-fast);
    padding: 2px;
    box-shadow: var(--lift), var(--shadow-1);
  }

  .switch.checked {
    background: var(--gradient-green);
    box-shadow:
      var(--lift),
      0 0 18px rgba(59, 220, 110, 0.4);
  }

  .thumb {
    display: block;
    width: 24px;
    height: 24px;
    background: #fff;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
    border-radius: 50%;
    transition: transform var(--motion-fast) var(--ease-spring);
  }

  .switch.checked .thumb {
    transform: translateX(20px);
  }

  :global([dir='rtl']) .switch.checked .thumb {
    transform: translateX(-20px);
  }
</style>
