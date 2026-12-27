<script lang="ts">
  import { Slider, Toggle } from '@halo/ui';
  import { appSettings } from '../state/settings.svelte';
  import { t } from '../i18n';
</script>

<div class="quick-settings">
  <Slider
    label={t('settings.musicVolume')}
    value={appSettings.current.music_volume}
    onchange={(value) => appSettings.set('music_volume', value)}
  />
  <Slider
    label={t('settings.sfxVolume')}
    value={appSettings.current.sfx_volume}
    onchange={(value) => appSettings.set('sfx_volume', value)}
  />
  <Toggle
    label={t('settings.haptics')}
    checked={appSettings.current.haptics_enabled}
    onchange={(value) => appSettings.set('haptics_enabled', value)}
  />
</div>

<style>
  .quick-settings {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
</style>
