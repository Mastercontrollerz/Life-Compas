<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { dayKey } from '../../lib/engine';
  import { byDay, type Entry } from '../../lib/modules/journal';
  import { locale } from '../../lib/i18n';
  import { addEntry, app, removeEntry, t } from '../../lib/store.svelte';

  let text = $state('');
  let mood = $state<number | undefined>();

  // Notities uit de avond-check-in tonen we hier ook, zodat alles op één plek staat.
  let all = $derived<(Entry & { checkin?: boolean })[]>([
    ...app.journal,
    ...Object.entries(app.checkins)
      .filter(([, c]) => c.note)
      .map(([k, c]) => ({ id: `ci-${k}`, at: c.at, text: c.note!, mood: c.mood, checkin: true }))
  ]);
  let days = $derived(byDay(all, dayKey));
  const fmtDay = (k: string) =>
    new Date(`${k}T12:00`).toLocaleDateString(locale(app.settings.lang), { weekday: 'long', day: 'numeric', month: 'long' });
  const time = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    addEntry(text, mood);
    text = '';
    mood = undefined;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('journal.title')}</h1>
  <p class="intro">{t('journal.intro')}</p>

  <form class="card" onsubmit={submit}>
    <label class="field" for="j-text">{t('journal.write')}</label>
    <textarea id="j-text" rows="4" bind:value={text} required></textarea>
    <p class="field" id="j-mood" style="margin-top: 10px">{t('journal.mood')}</p>
    <div class="pills" role="radiogroup" aria-labelledby="j-mood">
      {#each [1, 2, 3, 4, 5] as m (m)}
        <button type="button" role="radio" aria-checked={mood === m} onclick={() => (mood = mood === m ? undefined : m)}>{t(`ci.mood.${m}`)}</button>
      {/each}
    </div>
    <button class="big save" type="submit">{t('journal.save')}</button>
    <p class="muted">{t('journal.private')}</p>
  </form>

  {#if days.length === 0}
    <p class="muted" style="margin-top: 18px">{t('journal.empty')}</p>
  {/if}
  {#each days as d (d.day)}
    <h3>{fmtDay(d.day)}</h3>
    {#each d.items as e (e.id)}
      <article class="card entry">
        <p class="meta">
          {time(e.at)}{#if e.mood}{' · '}{t(`ci.mood.${e.mood}`)}{/if}{#if e.checkin}{' · '}{t('journal.checkin')}{/if}
        </p>
        <p class="txt">{e.text}</p>
        {#if !e.checkin}
          <button class="pill small" onclick={() => removeEntry(e.id)}>{t('journal.remove')}</button>
        {/if}
      </article>
    {/each}
  {/each}
</div>

<style>
  h3 {
    margin: 22px 0 0 4px;
    font-size: 14px;
    font-weight: 800;
    color: var(--muted);
  }
  .entry {
    margin-top: 8px;
  }
  .meta {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
    font-weight: 700;
  }
  .txt {
    margin: 6px 0 0;
    font-size: 16px;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .small {
    margin-top: 10px;
    height: 36px;
    font-size: 13px;
  }
</style>
