<script lang="ts">
  import { app, addInbox, inboxToTask, removeInbox, t } from '../lib/store.svelte';
  import { doneCount, isFinished } from '../lib/tasks';
  import Sheet from './Sheet.svelte';

  let text = $state('');
  let open = $state(false);
  let note = $state('');

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    addInbox(text);
    text = '';
    note = t('inbox.added');
    setTimeout(() => (note = ''), 2500);
  }

  function makeTask(id: string) {
    const task = inboxToTask(id);
    if (!task) return;
    open = false;
    location.hash = `#taak-${task.id}`;
  }

  let openTasks = $derived(app.tasks.filter((x) => !isFinished(x)));
</script>

<form class="bar" onsubmit={submit}>
  <label for="inbox-in" class="sr-only">{t('inbox.label')}</label>
  <input id="inbox-in" bind:value={text} placeholder={t('inbox.placeholder')} enterkeyhint="done" autocomplete="off" />
  <button type="button" class="count" aria-label={t('inbox.count', { n: app.inbox.length + openTasks.length })} onclick={() => (open = true)}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 13h5l1 3h6l1-3h5M5 5h14l2 8v6H3v-6z" /></svg>
    {app.inbox.length + openTasks.length}
  </button>
</form>
<p class="note" aria-live="polite">{note}</p>

<Sheet bind:open title={t('inbox.title')}>
  {#if app.inbox.length === 0}
    <p class="empty">{t('inbox.empty')}</p>
  {:else}
    <ul>
      {#each app.inbox as item (item.id)}
        <li>
          <span class="txt">{item.text}</span>
          <button class="pill" aria-label={t('task.make.label', { text: item.text })} onclick={() => makeTask(item.id)}>{t('task.make')}</button>
          <button class="pill" aria-label="{t('inbox.remove')}: {item.text}" onclick={() => removeInbox(item.id)}>×</button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if openTasks.length}
    <h3>{t('task.list')}</h3>
    <ul>
      {#each openTasks as task (task.id)}
        <li>
          <a class="txt" href="#taak-{task.id}" onclick={() => (open = false)} style="--c: var(--{task.dir})">
            <span class="dot" aria-hidden="true"></span>{task.title}
          </a>
          <span class="prog">{t('task.progress', { d: doneCount(task), n: task.steps.length })}</span>
        </li>
      {/each}
    </ul>
  {/if}
</Sheet>

<style>
  .bar {
    display: flex;
    gap: 8px;
  }
  input {
    flex: 1;
    height: 48px;
    padding: 0 18px;
    border: 1px solid var(--field-line);
    border-radius: 24px;
    background: var(--field);
    font-size: 16px;
  }
  input::placeholder {
    color: var(--muted);
  }
  .count {
    height: 48px;
    min-width: 48px;
    padding: 0 14px;
    border: 1px solid var(--field-line);
    border-radius: 24px;
    background: var(--field);
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 800;
    font-size: 15px;
  }
  .note {
    min-height: 20px;
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--muted);
    text-align: center;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .txt {
    flex: 1;
    overflow-wrap: anywhere;
  }
  a.txt {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    color: var(--ink);
    font-weight: 700;
    text-decoration: none;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 5px;
    background: var(--c);
    flex: none;
  }
  .prog {
    font-size: 13px;
    color: var(--muted);
  }
  h3 {
    margin: 18px 0 0;
    font-size: 14px;
    font-weight: 800;
    color: var(--muted);
  }
  .empty {
    color: var(--muted);
  }
</style>
