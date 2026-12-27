<script lang="ts">
  import type { GameManifest } from '@halo/game-sdk';
  import ContinueOverlay from './ContinueOverlay.svelte';

  interface Props {
    manifest: GameManifest | undefined;
    savedMode: string | undefined;
    targetMode: string;
    onContinue: () => void;
    onNewRun: () => void;
  }

  let { manifest, savedMode, targetMode, onContinue, onNewRun }: Props = $props();

  const nameOf = (id: string | undefined): string | undefined =>
    manifest?.modes.find((m) => m.id === id)?.name ?? id;
</script>

<ContinueOverlay
  highlightNewRun={Boolean(savedMode && savedMode !== targetMode)}
  savedModeName={nameOf(savedMode)}
  targetModeName={nameOf(targetMode)}
  {onContinue}
  {onNewRun}
/>
