<script lang="ts">
  import { ICONS, isIconName } from '../icons';

  interface Props {
    name: string;
    size?: number;
    /** Accessible name; omit for decorative icons. */
    label?: string;
  }

  let { name, size = 22, label }: Props = $props();

  const markup = $derived(isIconName(name) ? ICONS[name] : ICONS.game);
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.75"
  stroke-linecap="round"
  stroke-linejoin="round"
  role={label ? 'img' : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- markup comes from the static ICONS table, never user input -->
  {@html markup}
</svg>
