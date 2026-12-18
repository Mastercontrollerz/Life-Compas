<script lang="ts">
  // Hyperfocus-wacht: een wekker die je eraan herinnert om even op te staan.
  import BackLink from '../../components/BackLink.svelte';
  import { locale } from '../../lib/i18n';
  import { app, startGuard, stopGuard, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  const lengths = [30, 45, 60, 90];
  let minutes = $state(45);
  const clock = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });
  let active = $derived(app.guard && app.guard.until > now ? app.guard : null);

  async function start() {
    // Meldingen vragen mag; zonder werkt de wekker in de app zelf.
    try {
      if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
    } catch {
      // Geen meldingen: niet erg.
    }
    startGuard(minutes);
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('hyper.title')}</h1>
  <p class="intro">{t('hyper.intro')}</p>

  {#if active}
    <section class="card">
      <h2>{t('hyper.on', { time: clock(active.until) })}</h2>
      <p class="muted">{t('hyper.on.text')}</p>
      <button class="big save" onclick={stopGuard}>{t('hyper.stop')}</button>
    </section>
  {:else}
    <section class="card">
      <p class="field" id="hy-len">{t('hyper.len')}</p>
      <div class="len" role="radiogroup" aria-labelledby="hy-len">
        {#each lengths as l (l)}
          <button type="button" role="radio" aria-checked={minutes === l} onclick={() => (minutes = l)}>{l} min</button>
        {/each}
      </div>
      <button class="big save" onclick={start}>{t('hyper.start')}</button>
      <p class="muted">{t('hyper.tip')}</p>
    </section>
  {/if}
</div>

<style>
  .len {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
    margin-top: 6px;
  }
  .len button {
    height: 48px;
    border: 0;
    border-radius: 14px;
    background: var(--chip);
    font-weight: 700;
    font-size: 14px;
  }
  .len [aria-checked='true'] {
    background: var(--ink);
    color: var(--bg);
  }
</style>
