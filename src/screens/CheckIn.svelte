<script lang="ts">
  import { DIRECTIONS } from '../lib/directions';
  import { addDays, dayKey, dayStart, postponedToday, reschedule, type Energy, type LaterChoice } from '../lib/engine';
  import { dateLabel } from '../lib/i18n';
  import { SUGGESTIONS } from '../lib/suggestions';
  import { app, dirName, findTask, save, saveCheckin, setEnergy, t, type Mood } from '../lib/store.svelte';
  import { currentStep } from '../lib/tasks';

  let { now }: { now: number } = $props();
  const key = dayKey(Date.now());
  const tomorrow = dayKey(addDays(dayStart(Date.now()), 1));
  const prev = app.checkins[key];

  let mood = $state<Mood | undefined>(prev?.mood);
  let note = $state(prev?.note ?? '');
  let energy = $state<Energy | undefined>(app.energy[tomorrow]);
  let choices = $state<Record<string, LaterChoice>>({});
  let saved = $state(false);

  let doneToday = $derived(app.engine.done.filter((x) => x.at >= dayStart(now)).sort((a, b) => a.at - b.at));
  let stepped = $derived(DIRECTIONS.filter((d) => doneToday.some((x) => x.dir === d.id)).map((d) => dirName(d.id).toLowerCase()));

  // Wat vandaag met "Later" is uitgesteld, met een leesbare titel (hooguit drie).
  const left = postponedToday(app.engine, Date.now())
    .map((k) => {
      if (k.startsWith('task:')) {
        const task = findTask(k.slice(5));
        if (!task || !currentStep(task)) return null;
        return { key: k, title: task.title };
      }
      return SUGGESTIONS.some((s) => s.id === k) ? { key: k, title: t(`sug.${k}.title`) } : null;
    })
    .filter((x): x is { key: string; title: string } => !!x)
    .slice(0, 3);

  const moods: Mood[] = [1, 2, 3, 4, 5];
  const laters: LaterChoice[] = ['morgen', 'week', 'laat'];
  const energies: Energy[] = ['laag', 'midden', 'hoog'];
  const title = (x: { sid?: string; title?: string; dir: string }) =>
    x.title ?? (x.sid ? t(`sug.${x.sid}.title`) : dirName(x.dir as never));

  function finish() {
    const nowTs = Date.now();
    let engine = app.engine;
    for (const [k, c] of Object.entries(choices)) engine = reschedule(engine, k, c, nowTs);
    app.engine = engine;
    if (energy) setEnergy(tomorrow, energy);
    const c: { at: number; mood?: Mood; note?: string } = { at: nowTs };
    if (mood) c.mood = mood;
    if (note.trim()) c.note = note.trim();
    saveCheckin(key, c);
    save();
    saved = true;
    setTimeout(() => (location.hash = '#vandaag'), 1600);
  }
</script>

<p class="muted">{dateLabel(app.settings.lang, now)}</p>
<h1>{t('greet.avond')}</h1>
<p class="muted">{t('ci.intro')}</p>

<section class="card">
  <h2 id="mood-h">{t('ci.mood')}</h2>
  <div class="pills five" role="radiogroup" aria-labelledby="mood-h">
    {#each moods as m (m)}
      <button role="radio" aria-checked={mood === m} onclick={() => (mood = mood === m ? undefined : m)}>{t(`ci.mood.${m}`)}</button>
    {/each}
  </div>
</section>

<section class="card">
  <h2>{t('ci.done')}</h2>
  {#if doneToday.length}
    <ul>
      {#each doneToday as x, i (i)}
        <li><span class="check" style="background: var(--{x.dir})" aria-hidden="true">✓</span>{title(x)}</li>
      {/each}
    </ul>
    <p class="muted">{t('ci.done.steps', { list: stepped.join(', ').replace(/^./, (c) => c.toUpperCase()) })}</p>
  {:else}
    <p class="muted">{t('ci.done.none')}</p>
  {/if}
</section>

{#if left.length}
  <section class="card">
    <h2>{t('ci.left')}</h2>
    {#each left as l (l.key)}
      <p class="item">{l.title}</p>
      <p class="muted small" id="q-{l.key}">{t('ci.left.q')}</p>
      <div class="pills three" role="radiogroup" aria-labelledby="q-{l.key}">
        {#each laters as c (c)}
          <button role="radio" aria-checked={choices[l.key] === c} onclick={() => (choices[l.key] = c)}>{t(`ci.left.${c}`)}</button>
        {/each}
      </div>
    {/each}
  </section>
{/if}

<section class="card">
  <h2 id="en-h">{t('ci.energy')}</h2>
  <div class="pills three" role="radiogroup" aria-labelledby="en-h">
    {#each energies as e (e)}
      <button role="radio" aria-checked={energy === e} onclick={() => (energy = e)}>{t(`energy.${e}`)}</button>
    {/each}
  </div>
  <p class="muted small">{t('ci.energy.hint')}</p>
</section>

<label class="note-l" for="ci-note">{t('ci.note')} <span>{t('ci.note.private')}</span></label>
<textarea id="ci-note" rows="3" bind:value={note} placeholder={t('ci.note.placeholder')}></textarea>

<button class="big save" onclick={finish} disabled={saved}>{saved ? t('ci.thanks') : t('ci.save')}</button>

<style>
  h1 {
    margin: 2px 0 0;
    font-size: 26px;
    font-weight: 800;
  }
  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 800;
  }
  .muted {
    margin: 6px 0 0;
    font-size: 15px;
    color: var(--muted);
  }
  .small {
    font-size: 14px;
  }
  .card {
    margin-top: 12px;
    background: var(--card);
    box-shadow: var(--card-shadow);
    border-radius: 24px;
    padding: 18px;
  }
  .card:first-of-type {
    margin-top: 20px;
  }
  .pills {
    margin-top: 12px;
    display: grid;
    gap: 6px;
  }
  .five {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
  .three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .pills button {
    height: 44px;
    border: 0;
    border-radius: 14px;
    background: var(--chip);
    font-size: 14px;
    font-weight: 600;
    padding: 0 4px;
  }
  .pills [aria-checked='true'] {
    background: var(--ink);
    color: var(--bg);
    font-weight: 800;
  }
  ul {
    list-style: none;
    margin: 12px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
  }
  .check {
    width: 24px;
    height: 24px;
    border-radius: 12px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 800;
    color: var(--on-accent);
  }
  .item {
    margin: 12px 0 0;
    font-size: 15px;
    font-weight: 700;
  }
  .note-l {
    display: block;
    margin: 18px 0 6px 4px;
    font-size: 15px;
    font-weight: 800;
  }
  .note-l span {
    font-weight: 400;
    color: var(--muted);
  }
  textarea {
    width: 100%;
    padding: 14px 16px;
    border: 1px solid var(--field-line);
    border-radius: 18px;
    background: var(--field);
    font: inherit;
    font-size: 16px;
    resize: vertical;
  }
  .save {
    margin-top: 16px;
    background: var(--ink);
    color: var(--bg);
  }
</style>
