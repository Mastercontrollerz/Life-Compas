<script lang="ts">
  // Doe-het-samen-lijst: dingen om samen met je partner of dierbaarste te doen.
  import BackLink from '../../components/BackLink.svelte';
  import { dayStart } from '../../lib/engine';
  import { addTogether, app, dirName, doneTogether, removeTogether, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let text = $state('');
  let minutes = $state(30);
  let shared = $state('');

  function submit(e: SubmitEvent) {
    e.preventDefault();
    addTogether(text, Number(minutes));
    text = '';
    minutes = 30;
  }
  async function propose(what: string) {
    const msg = t('together.ask', { what });
    shared = msg;
    try {
      if (navigator.share) await navigator.share({ text: msg });
      else await navigator.clipboard.writeText(msg);
    } catch {
      // Niet gedeeld: de tekst staat op het scherm.
    }
  }
  const ago = (ts?: number) => {
    if (!ts) return t('together.never');
    const days = Math.round((dayStart(now) - dayStart(ts)) / 86_400_000);
    return days <= 0 ? t('together.today') : days === 1 ? t('together.yesterday') : t('together.days', { n: days });
  };
</script>

<div class="mod">
  <BackLink />
  <h1>{t('together.title')}</h1>
  <p class="intro">{t('together.intro', { dir: dirName('geliefde') })}</p>

  <section class="card">
    {#if app.together.length === 0}
      <p class="muted" style="margin: 0">{t('together.empty')}</p>
    {:else}
      <ul class="list">
        {#each app.together as x (x.id)}
          <li class="item">
            <span class="tx">{x.text}<small>{x.minutes} min · {ago(x.lastDone)}</small></span>
            <span class="acts">
              <button class="pill" onclick={() => propose(x.text)}>{t('together.propose')}</button>
              <button class="pill" onclick={() => doneTogether(x.id)}>{t('together.done')}</button>
              <button class="pill" aria-label="{t('thought.remove')}: {x.text}" onclick={() => removeTogether(x.id)}>✕</button>
            </span>
          </li>
        {/each}
      </ul>
    {/if}
    {#if shared}<p class="note-ok" role="status">{t('together.shared')}</p>{/if}
  </section>

  <form class="card" onsubmit={submit}>
    <label class="field" for="tg-in">{t('together.add')}</label>
    <input id="tg-in" class="in" bind:value={text} placeholder={t('together.add.ph')} required />
    <label class="field" style="margin-top: 10px">{t('together.min')}<input type="number" min="5" max="240" step="5" bind:value={minutes} /></label>
    <button class="big save" type="submit">{t('together.save')}</button>
  </form>
</div>

<style>
  .item {
    flex-wrap: wrap;
  }
  .item .tx {
    flex: 1 1 100%;
  }
  .acts {
    display: flex;
    gap: 6px;
    margin-left: auto;
  }
</style>
