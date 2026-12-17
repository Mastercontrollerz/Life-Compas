<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { addDays, dayStart } from '../../lib/engine';
  import { locale } from '../../lib/i18n';
  import { winsBetween } from '../../lib/modules/small';
  import { addWin, app, removeWin, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let text = $state('');
  let wins = $derived(winsBetween(app.engine.done, app.wins, dayStart(now), addDays(dayStart(now), 1)));
  const time = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    addWin(text);
    text = '';
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('wins.title')}</h1>
  <p class="intro">{t('wins.intro')}</p>

  <section class="card">
    <p class="big-n">{wins.length === 1 ? t('wins.count1') : t('wins.count', { n: wins.length })}</p>
    {#if wins.length === 0}
      <p class="muted">{t('wins.empty')}</p>
    {:else}
      <ul class="list">
        {#each wins as w, i (w.id ?? `${w.at}-${i}`)}
          <li>
            <span class="star" aria-hidden="true">★</span>
            <span class="tx">{w.title ?? t(`sug.${w.sid}.title`)}<small>{time(w.at)}{w.own ? ` · ${t('wins.own')}` : ''}</small></span>
            {#if w.own && w.id}
              <button class="pill" onclick={() => removeWin(w.id!)}>{t('thought.remove')}</button>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <form class="card" onsubmit={submit}>
    <label class="field" for="win-in">{t('wins.add')}</label>
    <div class="add" style="margin-top: 4px">
      <input id="win-in" class="in" bind:value={text} required />
      <button type="submit">{t('wins.save')}</button>
    </div>
  </form>
</div>

<style>
  .big-n {
    margin: 0 0 6px;
    font-size: 20px;
    font-weight: 800;
  }
  .star {
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--zelfzorg);
    color: var(--on-accent);
    font-size: 15px;
  }
</style>
