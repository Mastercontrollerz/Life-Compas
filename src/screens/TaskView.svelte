<script lang="ts">
  import ParkThought from '../components/ParkThought.svelte';
  import { DIRECTIONS, type DirectionId } from '../lib/directions';
  import { currentStep, doneCount, isFinished, recipeName, type Repeat } from '../lib/tasks';
  import { POSTPONE_LIMIT } from '../lib/modules/more';
  import {
    addStep,
    app,
    deleteTask,
    dirName,
    finishStep,
    findTask,
    postponeTask,
    addWin,
    splitStep,
    t,
    updateTask,
    setWhy
  } from '../lib/store.svelte';

  let { id }: { id: string } = $props();
  // Terug naar waar je vandaan kwam: het takenoverzicht of Vandaag.
  const backHref = (() => {
    try {
      return sessionStorage.getItem('kompas.from') === 'taken' ? '#taken' : '#vandaag';
    } catch {
      return '#vandaag';
    }
  })();
  const repeats: (Repeat | undefined)[] = [undefined, 'dag', 'week'];

  let task = $derived(findTask(id));
  let cur = $derived(task ? currentStep(task) : null);
  let curIndex = $derived(task && cur ? task.steps.indexOf(cur) : -1);

  // Timer: alleen in het geheugen, hoeft niet bewaard te worden.
  let endsAt = $state<number | null>(null);
  let left = $state(0);
  let note = $state('');
  let splitting = $state(false);
  let one = $state('');
  let two = $state('');
  let adding = $state(false);
  let newTitle = $state('');
  let newMin = $state(5);
  let sure = $state(false);
  let reward = $state<string | null>(null);
  let whyDraft = $state('');
  let whyOpen = $state(false);

  $effect(() => {
    if (endsAt === null) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      left = Math.max(0, Math.round((endsAt! - Date.now()) / 1000));
      if (left === 0) {
        clearInterval(timer);
        navigator.vibrate?.([200, 100, 200]);
      }
    };
    timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  });

  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // Taak-start in 2 minuten: alleen beginnen, daarna mag je stoppen.
  let short = $state(false);
  function start(min?: number) {
    if (!cur) return;
    note = '';
    short = min === 2;
    endsAt = Date.now() + (min ?? cur.minutes) * 60_000;
  }
  function stopShort() {
    if (cur) addWin(t('task.two.win', { title: cur.title }));
    endsAt = null;
    short = false;
    note = t('task.two.note');
  }
  function ready() {
    if (!task || !cur) return;
    finishStep(task.id, cur.id);
    endsAt = null;
  }
  function tooBig() {
    if (!task || !cur) return;
    if (cur.smaller?.length) {
      updateTask(task.id, (x) => splitStep(x, cur!.id, cur!.smaller!));
      return;
    }
    one = '';
    two = '';
    splitting = true;
  }
  function saveSplit(e: SubmitEvent) {
    e.preventDefault();
    if (!task || !cur) return;
    const half = Math.max(1, Math.round(cur.minutes / 2));
    updateTask(task.id, (x) => splitStep(x, cur!.id, [{ title: one, minutes: half }, { title: two, minutes: half }]));
    splitting = false;
  }
  function later() {
    if (!task) return;
    postponeTask(task.id);
    note = t('task.later.note');
  }
  function saveAdd(e: SubmitEvent) {
    e.preventDefault();
    if (!task || !newTitle.trim()) return;
    updateTask(task.id, (x) => addStep(x, newTitle, Math.max(1, Math.min(240, Number(newMin) || 5))));
    newTitle = '';
    newMin = 5;
  }
  function setDir(dir: DirectionId) {
    if (task) updateTask(task.id, (x) => ({ ...x, dir }));
  }
  function remove() {
    if (!sure) {
      sure = true;
      return;
    }
    deleteTask(id);
    location.hash = backHref;
  }
  function removeStep(stepId: string) {
    if (task) updateTask(task.id, (x) => ({ ...x, steps: x.steps.filter((s) => s.id !== stepId) }));
  }
</script>

<a class="back" href={backHref}>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
  {backHref === '#taken' ? t('tasks.title') : t('task.back')}
</a>

{#if !task}
  <p class="muted">{t('task.notfound')}</p>
{:else}
  {@const n = task.steps.length}
  {@const d = doneCount(task)}
  <div style="--c: var(--{task.dir}); --ci: var(--{task.dir}-ink)">
    <p class="kicker">{task.recipe ? t('task.recipe', { name: recipeName(task.recipe, app.settings.lang)! }) : t('task.own')}</p>
    <h1>{task.title}</h1>
    <p class="muted">{n ? t('task.summary', { n, d }) : t('task.summary.none')}</p>
    {#if n}
      <div class="bars" aria-hidden="true">
        {#each task.steps as s (s.id)}<span class:on={!!s.doneAt}></span>{/each}
      </div>
    {/if}

    {#if n === 0}
      <section class="card">
        <p class="muted">{t('task.unknown')}</p>
      </section>
    {:else if isFinished(task)}
      <section class="card">
        <p class="kicker">{t('task.finished')}</p>
        <p class="title">{t('task.finished.text')}</p>
        {#if app.rewards.length}
          {#if reward}
            <p class="reward" role="status">{t('reward.now', { item: reward })}</p>
          {:else}
            <p class="muted">{t('reward.pick')}</p>
            <div class="rewards">
              {#each app.rewards as r (r)}<button class="pill" onclick={() => (reward = r)}>{r}</button>{/each}
            </div>
          {/if}
        {/if}
      </section>
    {:else if cur}
      <section class="card" aria-label={t('task.stepOf', { i: curIndex + 1, n })} aria-live="polite">
        <p class="kicker">{t('task.stepOf', { i: curIndex + 1, n })}</p>
        <p class="title">{cur.title}</p>
        {#if task.why}<p class="why">{t('why.show', { why: task.why })}</p>{/if}
        {#if (task.moved ?? 0) >= POSTPONE_LIMIT && endsAt === null && !splitting}
          <p class="limit">{t('limit.text', { n: task.moved ?? 0 })}</p>
        {/if}
        {#if splitting}
          <form onsubmit={saveSplit}>
            <p class="muted">{t('task.split.hint')}</p>
            <label class="sr-only" for="split-1">{t('task.split.one')}</label>
            <input id="split-1" bind:value={one} placeholder={t('task.split.one')} required />
            <label class="sr-only" for="split-2">{t('task.split.two')}</label>
            <input id="split-2" bind:value={two} placeholder={t('task.split.two')} />
            <button class="big accent" type="submit">{t('task.split.save')}</button>
            <div class="row"><button class="pill" type="button" onclick={() => (splitting = false)}>{t('task.cancel')}</button></div>
          </form>
        {:else if endsAt !== null}
          <div class="timer">
            <span class="clock" role="timer">{mmss(left)}</span>
            <span class="muted">{left > 0 ? t('task.running') : t('task.timeUp')}</span>
          </div>
          {#if short && left === 0}
            <p class="note">{t('task.two.done')}</p>
            <button class="big accent" onclick={() => start()}>{t('task.two.more', { n: cur.minutes })}</button>
            <div class="row">
              <button class="pill" onclick={ready}>{t('task.ready')}</button>
              <button class="pill" onclick={stopShort}>{t('task.two.stop')}</button>
            </div>
          {:else}
            <button class="big accent" onclick={ready}>{t('task.ready')}</button>
            <div class="row"><button class="pill" onclick={() => ((endsAt = null), (short = false))}>{t('task.stop')}</button></div>
          {/if}
          <ParkThought />
        {:else}
          <button class="big accent" onclick={() => start()}>{t('task.start', { n: cur.minutes })}</button>
          {#if cur.minutes > 2}
            <button class="two" onclick={() => start(2)}>{t('task.two')}</button>
          {/if}
          <div class="row">
            <button class="pill" onclick={tooBig}>{t('task.tooBig')}</button>
            <button class="pill" onclick={later}>{t('task.otherTime')}</button>
          </div>
          {#if note}<p class="note">{note}</p>{/if}
        {/if}
      </section>
    {/if}

    {#if n}
      <h2>{t('task.all')}</h2>
      <ol class="steps">
        {#each task.steps as s, i (s.id)}
          <li class:done={!!s.doneAt} class:now={s === cur}>
            <span class="badge">{s.doneAt ? '✓' : i + 1}</span>
            <span class="st">
              {s.title}
              <small>{s.doneAt ? t('task.done') : s === cur ? t('now.min', { n: s.minutes }) : `${t('task.next')} · ${t('now.min', { n: s.minutes })}`}</small>
            </span>
            {#if !s.doneAt}
              <button class="x" aria-label="{t('task.remove')}: {s.title}" onclick={() => removeStep(s.id)}>×</button>
            {/if}
          </li>
        {/each}
      </ol>
    {/if}

    {#if adding || n === 0}
      <form class="add" onsubmit={saveAdd}>
        <label class="sr-only" for="add-title">{t('task.add.label')}</label>
        <input id="add-title" bind:value={newTitle} placeholder={t('task.add.label')} />
        <label class="sr-only" for="add-min">{t('task.minutes')}</label>
        <input id="add-min" class="min" type="number" min="1" max="240" inputmode="numeric" bind:value={newMin} />
        <button class="pill" type="submit">{t('task.add.save')}</button>
      </form>
    {:else}
      <button class="dashed" onclick={() => (adding = true)}>{t('task.add')}</button>
    {/if}

    <h2>{t('why.title')}</h2>
    {#if whyOpen}
      <form class="whyform" onsubmit={(e) => { e.preventDefault(); setWhy(task.id, whyDraft); whyOpen = false; }}>
        <label class="sr-only" for="why-in">{t('why.title')}</label>
        <input id="why-in" bind:value={whyDraft} placeholder={t('why.ph')} />
        <button class="pill" type="submit">{t('why.save')}</button>
      </form>
    {:else}
      <button class="dashed" onclick={() => { whyDraft = task.why ?? ''; whyOpen = true; }}>{task.why ? `“${task.why}”` : t('why.add')}</button>
    {/if}

    <h2 id="rep-h">{t('repeat.title')}</h2>
    <div class="dirs" role="radiogroup" aria-labelledby="rep-h">
      {#each repeats as r (r ?? 'none')}
        <button role="radio" aria-checked={task.repeat === r} style="--d: var(--ink)" onclick={() => updateTask(task.id, (x) => ({ ...x, repeat: r }))}>{t(`repeat.${r ?? 'none'}`)}</button>
      {/each}
    </div>

    <h2>{t('task.dir')}</h2>
    <div class="dirs">
      {#each DIRECTIONS as dd (dd.id)}
        <button aria-pressed={task.dir === dd.id} style="--d: var(--{dd.id})" onclick={() => setDir(dd.id)}>{dirName(dd.id)}</button>
      {/each}
    </div>

    <button class="pill wide" onclick={remove}>{sure ? t('task.delete.confirm') : t('task.delete')}</button>
  </div>
{/if}

<style>
  .why {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--muted);
    font-style: italic;
  }
  .limit {
    margin: 10px 0 0;
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--chip);
    font-size: 14px;
  }
  .reward {
    margin: 12px 0 0;
    font-size: 18px;
    font-weight: 800;
  }
  .rewards {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }
  .whyform {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }
  .whyform input {
    flex: 1;
    min-width: 0;
  }
  .two {
    display: block;
    width: 100%;
    height: 48px;
    margin-top: 8px;
    border: 2px solid var(--zelfzorg);
    border-radius: 16px;
    background: none;
    color: var(--ink);
    font-size: 16px;
    font-weight: 800;
  }
  .back {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 44px;
    margin-left: -6px;
    font-size: 15px;
    font-weight: 700;
    color: var(--ink);
    text-decoration: none;
  }
  .kicker {
    margin: 8px 0 0;
    font-size: 13px;
    font-weight: 800;
    color: var(--ci);
  }
  h1 {
    margin: 4px 0 0;
    font-size: 28px;
    line-height: 1.15;
    font-weight: 800;
    overflow-wrap: anywhere;
  }
  h2 {
    margin: 22px 0 8px 4px;
    font-size: 14px;
    font-weight: 800;
    color: var(--muted);
  }
  .muted {
    margin: 6px 0 0;
    font-size: 15px;
    color: var(--muted);
  }
  .bars {
    display: flex;
    gap: 4px;
    margin-top: 12px;
  }
  .bars span {
    flex: 1;
    height: 10px;
    border-radius: 5px;
    border: 1.5px solid var(--c);
    opacity: 0.5;
  }
  .bars span.on {
    background: var(--c);
    opacity: 1;
  }
  .card {
    margin-top: 18px;
    background: var(--card);
    box-shadow: var(--card-shadow);
    border-radius: 26px;
    padding: 20px;
  }
  .card .kicker {
    margin: 0;
  }
  .title {
    margin: 8px 0 16px;
    font-size: 23px;
    line-height: 1.2;
    font-weight: 800;
  }
  .accent {
    background: var(--c);
    color: var(--on-accent);
  }
  .row {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }
  .row .pill {
    flex: 1;
  }
  .note {
    margin: 10px 0 0;
    font-size: 14px;
    color: var(--muted);
    text-align: center;
  }
  .timer {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 14px;
  }
  .timer .muted {
    flex: 1;
    margin: 0;
    font-size: 14px;
  }
  .clock {
    flex: none;
    min-width: 3.2ch;
    font-size: 34px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  form input {
    width: 100%;
    height: 48px;
    margin-top: 8px;
    padding: 0 16px;
    border: 1px solid var(--field-line);
    border-radius: 24px;
    background: var(--field);
    font-size: 16px;
  }
  form .big {
    margin-top: 12px;
  }
  .steps {
    margin: 0;
    padding: 0;
    list-style: none;
    background: var(--card);
    box-shadow: var(--card-shadow);
    border-radius: 20px;
    overflow: hidden;
  }
  .steps li {
    min-height: 56px;
    padding: 10px 8px 10px 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    border-top: 1px solid var(--line);
  }
  .steps li:first-child {
    border-top: 0;
  }
  .steps li.done {
    opacity: 0.7;
  }
  .badge {
    width: 26px;
    height: 26px;
    border-radius: 13px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 800;
    border: 1.5px solid var(--line);
    color: var(--muted);
  }
  .done .badge {
    background: var(--c);
    border-color: var(--c);
    color: var(--on-accent);
  }
  .now .badge {
    background: var(--ink);
    border-color: var(--ink);
    color: var(--bg);
  }
  .st {
    flex: 1;
    font-size: 15px;
    line-height: 1.3;
    font-weight: 600;
  }
  .now .st {
    font-weight: 800;
  }
  .st small {
    display: block;
    font-size: 13px;
    font-weight: 400;
    color: var(--muted);
  }
  .x {
    width: 44px;
    height: 44px;
    border: 0;
    background: none;
    color: var(--muted);
    font-size: 22px;
  }
  .dashed {
    width: 100%;
    margin-top: 10px;
    height: 48px;
    border: 1.5px dashed var(--line);
    border-radius: 24px;
    background: transparent;
    color: var(--muted);
    font-size: 15px;
    font-weight: 700;
  }
  .add {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 10px;
  }
  .add input {
    margin: 0;
    flex: 1;
  }
  .add .min {
    flex: none;
    width: 76px;
    padding: 0 10px;
    text-align: center;
  }
  .add .pill {
    height: 48px;
  }
  .dirs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .dirs button {
    height: 40px;
    padding: 0 14px;
    border: 1.5px solid var(--d);
    border-radius: 20px;
    background: none;
    font-size: 14px;
    font-weight: 700;
  }
  .dirs [aria-pressed='true'],
  .dirs [aria-checked='true'] {
    background: var(--d);
    color: var(--on-accent);
  }
  .wide {
    width: 100%;
    margin-top: 24px;
  }
</style>
