<script lang="ts">
  // Bewegen en buiten: kleine beweegmomenten tellen ook.
  import BackLink from '../../components/BackLink.svelte';
  import { weekStart } from '../../lib/engine';
  import { MOVES, moveWeek } from '../../lib/modules/home';
  import { locale } from '../../lib/i18n';
  import { addDays } from '../../lib/engine';
  import { addMove, app, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let week = $derived(moveWeek(app.moves, weekStart(now)));
  let total = $derived(week.reduce((a, b) => a + b, 0));
  let max = $derived(Math.max(30, ...week));
  let what = $state('');
  let minutes = $state(10);
  let ok = $state('');
  const wd = (i: number) => new Date(addDays(weekStart(now), i)).toLocaleDateString(locale(app.settings.lang), { weekday: 'short' });

  function quick(m: { what: string; minutes: number }) {
    addMove(m.what, m.minutes);
    ok = t('move.logged', { what: m.what });
  }
  function submit(e: SubmitEvent) {
    e.preventDefault();
    addMove(what, Number(minutes));
    ok = t('move.logged', { what });
    what = '';
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('move.title')}</h1>
  <p class="intro">{t('move.intro')}</p>

  <section class="card">
    <h2>{t('move.week', { n: total })}</h2>
    <div class="bars">
      {#each week as m, i (i)}
        <div class="col">
          <small>{m || ''}</small>
          <span class="bar" style="height: {Math.max(4, (m / max) * 90)}px"></span>
          <small>{wd(i)}</small>
        </div>
      {/each}
    </div>
  </section>

  <section class="card">
    <h2>{t('move.quick')}</h2>
    <ul class="list">
      {#each MOVES[app.settings.lang] as m (m.what)}
        <li>
          <span class="tx">{m.what}<small>{m.minutes} min</small></span>
          <button class="pill" onclick={() => quick(m)}>{t('move.did')}</button>
        </li>
      {/each}
    </ul>
    {#if ok}<p class="note-ok" role="status">{ok}</p>{/if}
  </section>

  <form class="card" onsubmit={submit}>
    <div class="two" style="margin-top: 0">
      <label class="field">{t('move.what')}<input bind:value={what} placeholder={t('move.what.ph')} required /></label>
      <label class="field">{t('move.min')}<input type="number" min="1" max="300" bind:value={minutes} required /></label>
    </div>
    <button class="big save" type="submit">{t('move.add')}</button>
  </form>
</div>

<style>
  .bars {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 6px;
    align-items: end;
    margin-top: 10px;
  }
  .col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .col small {
    font-size: 12px;
    color: var(--muted);
    min-height: 15px;
  }
  .bar {
    width: 100%;
    border-radius: 8px;
    background: var(--zelfzorg);
  }
</style>
