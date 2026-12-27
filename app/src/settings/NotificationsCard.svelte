<script lang="ts">
  import { Toggle } from '@halo/ui';
  import { appSettings } from '../state/settings.svelte';
  import { canNotify } from '../telemetry/native';
  import { setAnalytics, setLifeAlerts, setPush } from '../telemetry/permissions';
  import { t } from '../i18n';
</script>

{#if canNotify()}
  <Toggle
    label={t('settings.notifyLives')}
    checked={appSettings.current.notify_lives}
    onchange={(on) => void setLifeAlerts(on)}
  />
  <Toggle
    label={t('settings.notifyPush')}
    checked={appSettings.current.notify_push}
    onchange={(on) => void setPush(on)}
  />
{/if}
<Toggle
  label={t('settings.analytics')}
  checked={appSettings.current.analytics_enabled}
  onchange={(on) => void setAnalytics(on)}
/>
