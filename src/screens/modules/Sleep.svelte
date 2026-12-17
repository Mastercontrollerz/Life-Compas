<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { average, duration, GOAL, hoursLabel, lastNights, shortOnSleep } from '../../lib/modules/sleep';
  import { locale } from '../../lib/i18n';
  import { app, saveSleep, t, today } from '../../lib/store.svelte';

  const key = today();
  const prev = app.sleep.find((x) => x.date === key);
  let bed = $state(prev?.bed ?? '23:00');
  let wake = $state(prev?.wake ?? '07:00');
  let quality = $state<number | undefined>(prev?.quality);
  let saved = $state(false);

  let nights = $derived(lastNights(app.sleep, Date.now()));
  let avg = $derived(average(app.sleep, Date.now()));
  let low = $derived(shortOnSleep(app.sleep, Date.now()));
  const max = 10 * 60;
  const wd = (date: string) => new Date(`${date}T12:00`).toLocaleDateString(locale(app.settings.lang), { weekday: 'short' });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    saveSleep({ date: key, bed, wake, ...(quality ? { quality } : {}) });
    saved = true;
    setTimeout(() => (saved = false), 2000);
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('sleep.title')}</h1>
  <p class="intro">{t('sleep.intro')}</p>

  <form class="card" onsubmit={submit}>
    <h2>{t('sleep.night')}</h2>
    <div class="two">
      <label class="field">{t('sleep.bed')}<input type="time" bind:value={bed} required /></label>
      <label class="field">{t('sleep.wake')}<input type="time" bind:value={wake} required /></label>
    </div>
    <p class="muted">{t('sleep.hours', { h: hoursLabel(duration({ bed, wake })) })}</p>
    <p class="field" id="sq" style="margin-top: 12px">{t('sleep.quality')}</p>
    <div class="pills" role="radiogroup" aria-labelledby="sq">
      {#each [1, 2, 3, 4, 5] as q (q)}
        <button type="button" role="radio" aria-checked={quality === q} onclick={() => (quality = quality === q ? undefined : q)}>{t(`sleep.q.${q}`)}</button>
      {/each}
    </div>
    <button class="big save" type="submit">{saved ? t('sleep.saved') : t('sleep.save')}</button>
  </form>

  <section class="card">
    <h2>{t('sleep.week')}</h2>
    <div class="chart" role="img" aria-label={nights.map((n) => `${wd(n.date)}: ${n.entry ? hoursLabel(duration(n.entry)) : t('sleep.empty')}`).join(', ')}>
      {#each nights as n (n.date)}
        {@const d = n.entry ? duration(n.entry) : 0}
        <div class="col">
          <span class="val">{n.entry ? hoursLabel(d) : '–'}</span>
          <span class="bar-wrap">
            <span class="goal" style="bottom: {(GOAL / max) * 100}%"></span>
            <span class="bar" class:short={d > 0 && d < 420} style="height: {Math.min(100, (d / max) * 100)}%"></span>
          </span>
          <span class="wd">{wd(n.date)}</span>
        </div>
      {/each}
    </div>
    <p class="muted">{avg !== null ? t('sleep.avg', { h: hoursLabel(avg) }) : t('sleep.none')}</p>
    <p class="muted">{low ? t('sleep.low') : t('sleep.ok')}</p>
  </section>
</div>

<style>
  .chart {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px;
    margin-top: 12px;
  }
  .col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .val {
    font-size: 11px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .bar-wrap {
    position: relative;
    width: 100%;
    height: 120px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  .goal {
    position: absolute;
    left: -3px;
    right: -3px;
    border-top: 1.5px dashed var(--line);
  }
  .bar {
    width: 70%;
    min-height: 2px;
    border-radius: 8px 8px 4px 4px;
    background: var(--zelfzorg);
  }
  .bar.short {
    background: var(--geliefde);
  }
  .wd {
    font-size: 12px;
    color: var(--muted);
  }
</style>
