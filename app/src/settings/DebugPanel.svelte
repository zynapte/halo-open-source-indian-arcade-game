<script lang="ts">
  import { onMount } from 'svelte';
  import { appSettings } from '../state/settings.svelte';
  import { Toggle, Button } from '@halo/ui';

  interface Props {
    onReset: () => void;
  }

  let { onReset }: Props = $props();

  let fps = $state(60);

  onMount(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animId: number;

    function count(): void {
      frameCount++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        fps = Math.round((frameCount * 1000) / (now - lastTime));
        frameCount = 0;
        lastTime = now;
      }
      animId = requestAnimationFrame(count);
    }

    animId = requestAnimationFrame(count);
    return () => cancelAnimationFrame(animId);
  });
</script>

<div class="debug-panel">
  <div class="header">
    <h3>Developer Debug Panel</h3>
    <span class="fps">{fps} FPS</span>
  </div>

  <div class="controls">
    <Toggle
      label="Show Sandbox Game"
      checked={appSettings.current.debug_enabled}
      onchange={(val) => appSettings.set('debug_enabled', val)}
    />

    <Button variant="danger" size="md" onclick={onReset}>Reset All Data (Debug)</Button>
  </div>
</div>

<style>
  .debug-panel {
    background: #1c1c2b;
    border-radius: var(--radius-md);
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  h3 {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-warning);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .fps {
    font-family: monospace;
    font-size: var(--text-sm);
    color: var(--color-success);
    background: var(--color-surface);
    padding: 2px 6px;
    border-radius: var(--radius-sm);
  }

  .controls {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
</style>
