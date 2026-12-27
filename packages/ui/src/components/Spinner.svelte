<script lang="ts">
  interface Props {
    size?: number;
    color?: string;
  }

  let { size = 24, color = 'var(--color-accent)' }: Props = $props();
</script>

<div
  class="spinner"
  style:width="{size}px"
  style:height="{size}px"
  style:border-top-color={color}
></div>

<style>
  .spinner {
    border: 3px solid var(--fill-3);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    display: inline-block;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
