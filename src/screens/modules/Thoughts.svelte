<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { locale } from '../../lib/i18n';
  import { addThought, app, removeThought, t, thoughtToTask } from '../../lib/store.svelte';

  let text = $state('');
  let ok = $state(false);
  const when = (ts: number) =>
    new Date(ts).toLocaleString(locale(app.settings.lang), { weekday: 'short', hour: 'numeric', minute: '2-digit' });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    addThought(text);
    text = '';
    ok = true;
  }
  function toTask(id: string) {
    const task = thoughtToTask(id);
    if (task) location.hash = `#taak-${task.id}`;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('thought.title')}</h1>
  <p class="intro">{t('thought.intro')}</p>

  <form class="card" onsubmit={submit}>
    <label class="field" for="th-in">{t('thought.input')}</label>
    <div class="add" style="margin-top: 4px">
      <input id="th-in" class="in" bind:value={text} oninput={() => (ok = false)} required />
      <button type="submit">{t('thought.park')}</button>
    </div>
    {#if ok}<p class="note-ok" role="status">{t('thought.parked')}</p>{/if}
  </form>

  <section class="card">
    {#if app.thoughts.length === 0}
      <p class="muted" style="margin: 0">{t('thought.empty')}</p>
    {:else}
      <ul class="list">
        {#each app.thoughts as x (x.id)}
          <li>
            <span class="tx">{x.text}<small>{when(x.at)}</small></span>
            <button class="pill" onclick={() => toTask(x.id)}>{t('thought.toTask')}</button>
            <button class="pill" onclick={() => removeThought(x.id)}>{t('thought.remove')}</button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>
