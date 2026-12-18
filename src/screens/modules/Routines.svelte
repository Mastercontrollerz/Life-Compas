<script lang="ts">
  // Routines: een vaste reeks kleine stapjes, elke dag opnieuw afvinken.
  import BackLink from '../../components/BackLink.svelte';
  import { dayKey } from '../../lib/engine';
  import { app, removeRoutine, saveRoutine, t, toggleRoutineStep } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let key = $derived(dayKey(now));
  let title = $state('');
  let steps = $state('');
  let editId = $state<string | undefined>();
  let adding = $state(false);

  function submit(e: SubmitEvent) {
    e.preventDefault();
    saveRoutine(title, steps.split('\n'), editId);
    title = '';
    steps = '';
    editId = undefined;
    adding = false;
  }
  function edit(id: string) {
    const r = app.routines.find((x) => x.id === id);
    if (!r) return;
    editId = id;
    title = r.title;
    steps = r.steps.join('\n');
    adding = true;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('routine.title')}</h1>
  <p class="intro">{t('routine.intro')}</p>

  {#each app.routines as r (r.id)}
    {@const done = r.done[key] ?? []}
    <section class="card">
      <h2>{r.title}</h2>
      <p class="muted" style="margin-top: 0">{done.length === r.steps.length ? t('routine.all') : t('routine.count', { d: done.length, n: r.steps.length })}</p>
      <div class="steps">
        {#each r.steps as s, i (i)}
          <button class="step" aria-pressed={done.includes(i)} onclick={() => toggleRoutineStep(r.id, i, key)}>
            <span class="box" aria-hidden="true">{done.includes(i) ? '✓' : i + 1}</span>{s}
          </button>
        {/each}
      </div>
      <div class="row">
        <button class="pill" onclick={() => edit(r.id)}>{t('spots.edit')}</button>
        <button class="pill" onclick={() => removeRoutine(r.id)}>{t('thought.remove')}</button>
      </div>
    </section>
  {/each}

  {#if adding || app.routines.length === 0}
    <form class="card" onsubmit={submit}>
      <label class="field" for="rt-title">{t('routine.name')}</label>
      <input id="rt-title" class="in" bind:value={title} placeholder={t('routine.name.ph')} required />
      <label class="field" for="rt-steps" style="margin-top: 10px">{t('routine.steps')}</label>
      <textarea id="rt-steps" rows="5" bind:value={steps} placeholder={t('routine.steps.ph')} required></textarea>
      <button class="big save" type="submit">{t('routine.save')}</button>
    </form>
  {:else}
    <button class="pill newr" onclick={() => (adding = true)}>{t('routine.new')}</button>
  {/if}
</div>

<style>
  .steps {
    display: grid;
    gap: 6px;
    margin-top: 10px;
  }
  .step {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    padding: 6px 12px;
    border: 0;
    border-radius: 16px;
    background: var(--chip);
    color: var(--ink);
    font-size: 16px;
    font-weight: 700;
    text-align: left;
  }
  .step[aria-pressed='true'] {
    color: var(--muted);
    text-decoration: line-through;
  }
  .box {
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid var(--zelfzorg);
    display: grid;
    place-items: center;
    font-size: 13px;
    text-decoration: none;
  }
  [aria-pressed='true'] .box {
    background: var(--zelfzorg);
    color: var(--on-accent);
  }
  .row {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .newr {
    display: block;
    margin: 16px auto 0;
  }
</style>
