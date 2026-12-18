<script lang="ts">
  // Wachtkamer-modus: tot je afspraak stelt Kompas alleen dingen voor die op tijd klaar zijn.
  import BackLink from '../../components/BackLink.svelte';
  import { waitMinutes } from '../../lib/modules/extra';
  import { locale } from '../../lib/i18n';
  import { app, startWait, stopWait, t, updateWait } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  const pad = (n: number) => String(n).padStart(2, '0');
  const inAnHour = () => {
    const d = new Date(Date.now() + 60 * 60_000);
    return `${pad(d.getHours())}:${pad(Math.floor(d.getMinutes() / 5) * 5)}`;
  };
  let time = $state(inAnHour());
  let label = $state('');
  let left = $derived(waitMinutes(app.wait, now));
  const clock = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    const [h, m] = time.split(':').map(Number);
    const d = new Date();
    d.setHours(h || 0, m || 0, 0, 0);
    // Een tijd die al voorbij is, bedoelt morgen.
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    startWait(d.getTime(), label);
    location.hash = '#vandaag';
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('wait.title')}</h1>
  <p class="intro">{t('wait.intro')}</p>

  {#if app.wait && left !== null}
    <section class="card">
      <h2>{app.wait.label ? t('wait.on.label', { label: app.wait.label, time: clock(app.wait.until) }) : t('wait.on', { time: clock(app.wait.until) })}</h2>
      <p class="muted">{t('wait.left', { n: left })}</p>
      <button class="big save" onclick={stopWait}>{t('wait.stop')}</button>
    </section>
    <section class="card">
      <h2>{t('prep.title')}</h2>
      <p class="muted" style="margin-top: 0">{t('prep.text')}</p>
      <label class="field" for="pr-q" style="margin-top: 10px">{t('prep.questions')}</label>
      <textarea id="pr-q" rows="3" value={app.wait.questions ?? ''} onchange={(e) => updateWait({ questions: e.currentTarget.value })}></textarea>
      <label class="field" for="pr-b" style="margin-top: 10px">{t('prep.bring')}</label>
      <textarea id="pr-b" rows="3" value={app.wait.bring ?? ''} onchange={(e) => updateWait({ bring: e.currentTarget.value })}></textarea>
      <p class="muted">{t('prep.saved')}</p>
    </section>
  {:else}
    <form class="card" onsubmit={submit}>
      <div class="two" style="margin-top: 0">
        <label class="field">{t('wait.time')}<input type="time" bind:value={time} required /></label>
        <label class="field">{t('wait.what')}<input bind:value={label} placeholder={t('wait.what.ph')} /></label>
      </div>
      <button class="big save" type="submit">{t('wait.start')}</button>
    </form>
  {/if}
</div>
