<script lang="ts">
  import { currentStep, doneCount, isFinished, nextRound, pickedToday, type Task } from '../lib/tasks';
  import { app, newTask, t, today, toggleTodayTask } from '../lib/store.svelte';
  import { locale } from '../lib/i18n';

  type View = 'open' | 'repeat' | 'done';
  const views: View[] = ['open', 'repeat', 'done'];
  let view = $state<View>('open');
  let title = $state('');
  let note = $state('');

  let key = $derived(today());
  let picked = $derived(pickedToday(app.tasks, key).length);
  let list = $derived.by(() => {
    const all = app.tasks;
    if (view === 'repeat') return all.filter((x) => x.repeat);
    if (view === 'done') return all.filter((x) => isFinished(x) && !x.repeat).sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));
    // Open: eerst wat voor vandaag gekozen is.
    return all.filter((x) => !isFinished(x)).sort((a, b) => Number(b.today === key) - Number(a.today === key));
  });

  function create(e: SubmitEvent) {
    e.preventDefault();
    const task = newTask(title);
    title = '';
    if (task) location.hash = `#taak-${task.id}`;
  }
  function star(task: Task) {
    note = toggleTodayTask(task.id) ? '' : t('tasks.today.full');
  }
  const fmtDay = (ts: number) => new Date(ts).toLocaleDateString(locale(app.settings.lang), { weekday: 'long', day: 'numeric', month: 'long' });
  function keyNav(e: KeyboardEvent) {
    const i = views.indexOf(view);
    if (e.key === 'ArrowRight') view = views[(i + 1) % 3];
    if (e.key === 'ArrowLeft') view = views[(i + 2) % 3];
  }
</script>

<h1>{t('tasks.title')}</h1>

<form class="new" onsubmit={create}>
  <label class="sr-only" for="new-task">{t('tasks.new.label')}</label>
  <input id="new-task" bind:value={title} placeholder={t('tasks.new')} autocomplete="off" />
  <button class="pill" type="submit">{t('tasks.add')}</button>
</form>

<div class="tabs" role="tablist" aria-label={t('tasks.tabs')} tabindex="-1" onkeydown={keyNav}>
  {#each views as v (v)}
    <button role="tab" aria-selected={view === v} tabindex={view === v ? 0 : -1} onclick={() => (view = v)}>{t(`tasks.${v}`)}</button>
  {/each}
</div>

{#if view === 'open'}
  <p class="muted">{t('tasks.today.hint')} <b>{t('tasks.today.count', { n: picked })}</b></p>
  {#if note}<p class="warn" role="status">{note}</p>{/if}
{/if}

{#if list.length === 0}
  <p class="muted empty">{t(`tasks.empty.${view}`)}</p>
{:else}
  <ul>
    {#each list as task (task.id)}
      {@const step = currentStep(task)}
      {@const n = task.steps.length}
      {@const back = nextRound(task)}
      <li style="--c: var(--{task.dir})">
        <a href="#taak-{task.id}">
          <span class="dot" aria-hidden="true"></span>
          <span class="txt">
            <b>{task.title}</b>
            <small>
              {#if task.repeat}{t(`repeat.${task.repeat}`)} · {/if}
              {#if isFinished(task)}
                {back ? t('tasks.back.at', { day: fmtDay(back) }) : t('task.finished')}
              {:else if step}
                {t('tasks.next', { step: step.title })}
              {:else}
                {t('tasks.nosteps')}
              {/if}
            </small>
            {#if n}
              <span class="bars" aria-hidden="true">{#each task.steps as s (s.id)}<i class:on={!!s.doneAt}></i>{/each}</span>
            {/if}
          </span>
          {#if n}<span class="prog">{t('task.progress', { d: doneCount(task), n })}</span>{/if}
        </a>
        {#if view === 'open'}
          <button
            class="star"
            aria-pressed={task.today === key}
            aria-label={t(task.today === key ? 'tasks.today.remove' : 'tasks.today.add', { title: task.title })}
            onclick={() => star(task)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill={task.today === key ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" /></svg>
          </button>
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  h1 {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
  }
  .new {
    display: flex;
    gap: 8px;
    margin-top: 14px;
  }
  .new input {
    flex: 1;
    height: 48px;
    padding: 0 18px;
    border: 1px solid var(--field-line);
    border-radius: 24px;
    background: var(--field);
    font-size: 16px;
  }
  .new .pill {
    height: 48px;
    border-radius: 24px;
  }
  .tabs {
    margin-top: 14px;
    background: var(--chip);
    border-radius: 22px;
    padding: 4px;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
  }
  .tabs button {
    height: 40px;
    border: 0;
    border-radius: 18px;
    font-size: 14px;
    background: transparent;
    color: var(--muted);
    font-weight: 600;
  }
  .tabs [aria-selected='true'] {
    background: var(--card);
    color: var(--ink);
    font-weight: 800;
  }
  .muted {
    margin: 12px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  .muted b {
    color: var(--ink);
  }
  .empty {
    margin-top: 20px;
    font-size: 15px;
  }
  .warn {
    margin: 8px 0 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--geliefde-ink);
  }
  ul {
    list-style: none;
    margin: 14px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  li {
    display: flex;
    align-items: center;
    background: var(--card);
    box-shadow: var(--card-shadow);
    border-radius: 20px;
  }
  li a {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 6px 14px 16px;
    color: var(--ink);
    text-decoration: none;
  }
  .dot {
    width: 12px;
    height: 12px;
    border-radius: 6px;
    background: var(--c);
    flex: none;
  }
  .txt {
    flex: 1;
  }
  .txt b {
    display: block;
    font-weight: 800;
    overflow-wrap: anywhere;
  }
  .txt small {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    color: var(--muted);
  }
  .bars {
    display: flex;
    gap: 3px;
    margin-top: 8px;
  }
  .bars i {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    border: 1.2px solid var(--c);
    opacity: 0.5;
  }
  .bars i.on {
    background: var(--c);
    opacity: 1;
  }
  .prog {
    font-size: 13px;
    color: var(--muted);
    white-space: nowrap;
  }
  .star {
    width: 48px;
    height: 48px;
    margin-right: 6px;
    border: 0;
    background: none;
    color: var(--muted);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }
  .star[aria-pressed='true'] {
    color: var(--werk-ink);
  }
</style>
