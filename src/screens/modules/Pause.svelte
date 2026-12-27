<script lang="ts">
  // Pauzemodus: Kompas stelt even niets voor. Je hoeft niets.
  import BackLink from '../../components/BackLink.svelte';
  import { pauseUntil, paused } from '../../lib/modules/home';
  import { locale } from '../../lib/i18n';
  import { app, setPause, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  const kinds = ['uur', 'dag', 'morgen', 'week'] as const;
  let on = $derived(paused(app.pause, now));
  const when = (ts: number) =>
    new Date(ts).toLocaleString(locale(app.settings.lang), { weekday: 'long', hour: 'numeric', minute: '2-digit' });
</script>

<div class="mod">
  <BackLink />
  <h1>{t('pause.title')}</h1>
  <p class="intro">{t('pause.intro')}</p>

  {#if on && app.pause}
    <section class="card">
      <h2>{t('pause.on', { when: when(app.pause) })}</h2>
      <p class="muted">{t('pause.on.text')}</p>
      <button class="big save" onclick={() => setPause(null)}>{t('pause.resume')}</button>
    </section>
  {:else}
    <section class="card">
      <h2>{t('pause.how')}</h2>
      <div class="kinds">
        {#each kinds as k (k)}
          <button class="pill k" onclick={() => setPause(pauseUntil(k, Date.now()))}>{t(`pause.${k}`)}</button>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .kinds {
    display: grid;
    gap: 8px;
    margin-top: 10px;
  }
  .k {
    height: 52px;
    font-size: 16px;
  }
</style>
