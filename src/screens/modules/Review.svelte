<script lang="ts">
  import { untrack } from 'svelte';
  import BackLink from '../../components/BackLink.svelte';
  import { DIRECTIONS, STEPS } from '../../lib/directions';
  import { addDays, levels, weekStart } from '../../lib/engine';
  import { locale } from '../../lib/i18n';
  import { app, dirName, reviewKey, saveReview, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let key = $derived(reviewKey(now));
  let lv = $derived(levels(app.engine, now));
  const saved = untrack(() => app.reviews[reviewKey(now)]);
  let good = $state(saved?.good ?? '');
  let hard = $state(saved?.hard ?? '');
  let thanks = $state(saved?.thanks ?? '');
  let change = $state(saved?.change ?? '');
  let ok = $state(false);
  // Wat je vorige week anders wilde doen.
  let prev = $derived(app.reviews[reviewKey(addDays(weekStart(now), -7))]);
  let past = $derived(
    Object.entries(app.reviews)
      .filter(([k]) => k !== key)
      .sort(([a], [b]) => b.localeCompare(a))
  );
  const fmt = (k: string) => new Date(`${k}T12:00`).toLocaleDateString(locale(app.settings.lang), { day: 'numeric', month: 'long' });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    saveReview(key, { good, hard, thanks, change });
    ok = true;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('review.title')}</h1>
  <p class="intro">{t('review.intro')}</p>

  <section class="card">
    <h2>{t('review.week')}</h2>
    <ul class="bars">
      {#each DIRECTIONS as d (d.id)}
        <li>
          <span>{dirName(d.id, true)}</span>
          <span class="bar" aria-label="{lv[d.id]} / {STEPS}"><i style="width: {(lv[d.id] / STEPS) * 100}%; background: var(--{d.id})"></i></span>
          <b>{lv[d.id]}</b>
        </li>
      {/each}
    </ul>
    {#if prev?.change}
      <p class="muted">{t('review.prev', { text: prev.change })}</p>
    {/if}
  </section>

  <form class="card" onsubmit={submit}>
    <label class="field" for="rv-good">{t('review.good')}</label>
    <input id="rv-good" class="in" bind:value={good} oninput={() => (ok = false)} />
    <label class="field gap" for="rv-hard">{t('review.hard')}</label>
    <input id="rv-hard" class="in" bind:value={hard} oninput={() => (ok = false)} />
    <label class="field gap" for="rv-thanks">{t('review.thanks')}</label>
    <input id="rv-thanks" class="in" bind:value={thanks} oninput={() => (ok = false)} />
    <label class="field gap" for="rv-change">{t('review.change')}</label>
    <input id="rv-change" class="in" bind:value={change} oninput={() => (ok = false)} />
    <button class="big save" type="submit">{t('review.save')}</button>
    {#if ok}<p class="note-ok" role="status">{t('review.saved')}</p>{/if}
  </form>

  {#each past as [k, r] (k)}
    <article class="card">
      <h2>{t('review.of', { date: fmt(k) })}</h2>
      {#if r.good}<p class="line"><b>{t('review.good')}</b> {r.good}</p>{/if}
      {#if r.hard}<p class="line"><b>{t('review.hard')}</b> {r.hard}</p>{/if}
      {#if r.thanks}<p class="line"><b>{t('review.thanks')}</b> {r.thanks}</p>{/if}
      {#if r.change}<p class="line"><b>{t('review.change')}</b> {r.change}</p>{/if}
    </article>
  {/each}
</div>

<style>
  .bars {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .bars li {
    display: grid;
    grid-template-columns: 112px 1fr 18px;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    font-weight: 700;
  }
  .bar {
    height: 10px;
    border-radius: 5px;
    background: var(--chip);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    border-radius: 5px;
  }
  .gap {
    margin-top: 12px;
  }
  .line {
    margin: 8px 0 0;
    font-size: 15px;
    line-height: 1.45;
  }
  .line b {
    display: block;
    font-size: 13px;
    color: var(--muted);
  }
</style>
