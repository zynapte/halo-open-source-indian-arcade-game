<script lang="ts">
  import Shield from '@lucide/svelte/icons/shield';
  import Medal from '@lucide/svelte/icons/medal';
  import Award from '@lucide/svelte/icons/award';
  import Gem from '@lucide/svelte/icons/gem';
  import Swords from '@lucide/svelte/icons/swords';
  import Zap from '@lucide/svelte/icons/zap';
  import Flame from '@lucide/svelte/icons/flame';
  import Crown from '@lucide/svelte/icons/crown';
  import Trophy from '@lucide/svelte/icons/trophy';
  import Star from '@lucide/svelte/icons/star';
  import type { Component } from 'svelte';

  interface Props {
    /** Icon key from the tier and mastery tables, e.g. "crown". */
    name: string;
    size?: number;
  }

  const ICONS: Record<string, Component<{ size?: number }>> = {
    shield: Shield,
    medal: Medal,
    award: Award,
    gem: Gem,
    swords: Swords,
    zap: Zap,
    flame: Flame,
    crown: Crown,
    trophy: Trophy,
    star: Star,
  };

  let { name, size = 16 }: Props = $props();
  const Glyph = $derived(ICONS[name] ?? Star);
</script>

<Glyph {size} aria-hidden="true" />
