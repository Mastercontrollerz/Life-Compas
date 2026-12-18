<script lang="ts">
  // Gewoontezaadje: één kleine gewoonte tegelijk. Geen reeksen: elke dag telt op zich.
  import BackLink from '../../components/BackLink.svelte';
  import { dayKey } from '../../lib/engine';
  import { HABIT_READY, habitDays } from '../../lib/modules/extra';
  import type { Daypart } from '../../lib/suggestions';
  import { locale } from '../../lib/i18n';
  import { app, clearHabit, setHabit, t, tickHabit } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  const parts: Daypart[] = ['ochtend', 'middag', 'avond'];
  let title = $state('');
  let when = $state<Daypart>('ochtend');
  let sure = $state(false);
  let key = $derived(dayKey(now));
  let days = $derived(app.habit ? habitDays(app.habit, now) : []);
  let count = $derived(days.filter((d) => d.ok).length);
  const wd = (k: string) => new Date(`${k}T12:00`).toLocaleDateString(locale(app.settings.lang), { weekday: 'narrow' });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    setHabit(title, when);
    title = '';
  }
  function newSeed() {
    if (!sure) {
      sure = true;
      return;
    }
    clearHabit();
    sure = false;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('habit.title')}</h1>
  <p class="intro">{t('habit.intro')}</p>

  {#if app.habit}
    <section class="card">
      <p class="when">{t(`part.${app.habit.when}`)}</p>
      <h2 class="ht">{app.habit.title}</h2>
      <button class="big save" aria-pressed={app.habit.days.includes(key)} onclick={() => tickHabit(key)}>
        {app.habit.days.includes(key) ? t('habit.didToday') : t('habit.do')}
      </button>
      <div class="dots" aria-label={t('habit.count', { n: count })}>
        {#each days as d (d.day)}
          <span class="dot" class:ok={d.ok} class:today={d.day === key}><i>{wd(d.day)}</i></span>
        {/each}
      </div>
      <p class="muted">{t('habit.count', { n: count })}</p>
      {#if count >= HABIT_READY}<p class="note-ok">{t('habit.ready')}</p>{/if}
      <button class="pill again" onclick={newSeed}>{sure ? t('habit.sure') : t('habit.new')}</button>
    </section>
  {:else}
    <form class="card" onsubmit={submit}>
      <label class="field" for="hb-in">{t('habit.what')}</label>
      <input id="hb-in" class="in" bind:value={title} placeholder={t('habit.what.ph')} required />
      <p class="field" id="hb-when" style="margin-top: 10px">{t('habit.when')}</p>
      <div class="pills three" role="radiogroup" aria-labelledby="hb-when">
        {#each parts as p (p)}
          <button type="button" role="radio" aria-checked={when === p} onclick={() => (when = p)}>{t(`part.${p}`)}</button>
        {/each}
      </div>
      <button class="big save" type="submit">{t('habit.plant')}</button>
      <p class="muted">{t('habit.tip')}</p>
    </form>
  {/if}
</div>

<style>
  .when {
    margin: 0;
    font-size: 13px;
    font-weight: 800;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .ht {
    font-size: 22px;
    margin-top: 2px;
  }
  .dots {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 6px;
    margin-top: 16px;
  }
  .dot {
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--chip);
    display: grid;
    place-items: center;
    font-size: 11px;
    font-weight: 700;
    color: var(--muted);
  }
  .dot i {
    font-style: normal;
  }
  .dot.ok {
    background: var(--zelfzorg);
    color: var(--on-accent);
  }
  .dot.today {
    outline: 2px solid var(--ink);
    outline-offset: 1px;
  }
  .three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .again {
    display: block;
    margin: 12px auto 0;
  }
</style>
