<script lang="ts">
  import { Icon } from '@halo/ui';
  import { registry } from '../registry';
  import { t } from '../i18n';

  const gameCredits = registry.filter((item) => item.manifest.credits);
</script>

<section class="credits">
  <h3 class="title">{t('settings.credits')}</h3>
  <p class="subtitle">{t('credits.subtitle')}</p>

  {#each gameCredits as item (item.manifest.id)}
    <div class="card">
      <div class="card-head">
        <span class="game-icon" style="color: {item.manifest.accent}">
          <Icon name={item.manifest.icon} size={20} />
        </span>
        <h3>{item.manifest.name}</h3>
      </div>
      <p>{item.manifest.credits}</p>
    </div>
  {/each}

  <p class="muted-note">{t('credits.disclaimer')}</p>

  <!-- Fonts & Design -->
  <div class="card">
    <h3>{t('credits.fontsTitle')}</h3>
    <p>{t('credits.fontsBody')}</p>
    <p class="muted">{t('credits.fontsLicense')}</p>
  </div>

  <!-- Icons -->
  <div class="card">
    <h3>{t('credits.iconsTitle')}</h3>
    <p>{t('credits.iconsBody')}</p>
    <p class="muted">{t('credits.iconsLicense')}</p>
  </div>

  <!-- Tech Stack -->
  <div class="card">
    <h3>{t('credits.techTitle')}</h3>
    <p>{t('credits.techBody')}</p>
    <p class="muted">{t('credits.techMuted')}</p>
  </div>
</section>

<style>
  .credits {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-lg);
  }

  .subtitle {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .muted-note {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    line-height: 1.45;
  }

  .card {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-4);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .card-head {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }

  .game-icon {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .card h3 {
    margin: 0 0 var(--space-2);
    font-size: var(--text-md);
    color: var(--color-text);
  }

  .card-head h3 {
    margin: 0;
  }

  .card p {
    margin: 0 0 var(--space-1);
    font-size: var(--text-sm);
    color: var(--color-text);
    line-height: 1.45;
  }

  .card .muted {
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }
</style>
