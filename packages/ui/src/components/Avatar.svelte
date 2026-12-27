<script lang="ts">
  import Icon from './Icon.svelte';
  import { AVATAR_ICONS } from '../icons';

  const HUE_STEP = 30;

  interface Props {
    id: string;
    size?: number;
  }

  let { id, size = 44 }: Props = $props();

  const ICON_RATIO = 0.5;
  const index = $derived.by(() => {
    const parsed = /^av-(\d{2})$/.exec(id);
    return parsed ? (Number(parsed[1]) - 1 + AVATAR_ICONS.length) % AVATAR_ICONS.length : 0;
  });
  const hue = $derived(index * HUE_STEP + 250);
</script>

<div
  class="avatar"
  style:width="{size}px"
  style:height="{size}px"
  style:background="hsl({hue} 55% 52%)"
>
  <Icon name={AVATAR_ICONS[index] ?? 'star'} size={Math.round(size * ICON_RATIO)} />
</div>

<style>
  .avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    color: #fff;
    flex-shrink: 0;
    box-shadow: 0 4px 12px rgba(2, 0, 12, 0.5);
  }
</style>
