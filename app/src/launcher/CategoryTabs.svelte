<script lang="ts">
  import { ChipRow } from '@halo/ui';
  import type { ShelfId } from './categories';
  import { uiFx } from '../ui/feedback';
  import { t } from '../i18n';

  interface Props {
    categories: ShelfId[];
    selected: ShelfId;
    onpick: (category: ShelfId) => void;
  }

  let { categories, selected, onpick }: Props = $props();

  const items = $derived(
    categories.map((id) => ({
      id,
      label: t(id === 'popular' ? 'launcher.popular' : `category.${id}`),
    })),
  );

  function pick(category: ShelfId): void {
    uiFx.open();
    onpick(category);
  }
</script>

<ChipRow {items} value={selected} kind="shelf" onpick={pick} />
