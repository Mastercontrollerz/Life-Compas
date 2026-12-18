<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { addDays, dayStart } from '../../lib/engine';
  import { locale } from '../../lib/i18n';
  import { winsBetween } from '../../lib/modules/small';
  import { addWin, app, removeWin, setRewards, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let text = $state('');
  let rew = $state('');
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

  <section class="card">
    <h2>{t('reward.title')}</h2>
    <p class="muted" style="margin-top: 0">{t('reward.text')}</p>
    <ul class="list">
      {#each app.rewards as r, i (`${i}-${r}`)}
        <li><span class="tx">{r}</span><button class="pill" onclick={() => setRewards(app.rewards.filter((_, j) => j !== i))}>{t('thought.remove')}</button></li>
      {/each}
    </ul>
    <form class="add" style="margin-top: 8px" onsubmit={(e) => { e.preventDefault(); setRewards([...app.rewards, rew]); rew = ''; }}>
      <label class="sr-only" for="rw-in">{t('reward.add')}</label>
      <input id="rw-in" class="in" bind:value={rew} placeholder={t('reward.add')} required />
      <button type="submit">{t('wins.save')}</button>
    </form>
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
