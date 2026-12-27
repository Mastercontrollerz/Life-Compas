<script lang="ts">
  // Waar ligt het? Schrijf op waar je belangrijke spullen legt.
  import BackLink from '../../components/BackLink.svelte';
  import { findSpots } from '../../lib/modules/home';
  import { app, removeSpot, saveSpot, t } from '../../lib/store.svelte';

  let q = $state('');
  let thing = $state('');
  let where = $state('');
  let editId = $state<string | undefined>();
  let list = $derived(findSpots(app.spots, q));

  function submit(e: SubmitEvent) {
    e.preventDefault();
    saveSpot(thing, where, editId);
    thing = '';
    where = '';
    editId = undefined;
  }
  function edit(id: string) {
    const s = app.spots.find((x) => x.id === id);
    if (!s) return;
    thing = s.thing;
    where = s.where;
    editId = id;
    document.getElementById('sp-thing')?.focus();
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('spots.title')}</h1>
  <p class="intro">{t('spots.intro')}</p>

  <section class="card">
    <label class="sr-only" for="sp-q">{t('spots.search')}</label>
    <input id="sp-q" class="in" type="search" bind:value={q} placeholder={t('spots.search')} />
    {#if list.length === 0}
      <p class="muted">{q ? t('spots.none') : t('spots.empty')}</p>
    {:else}
      <ul class="list" style="margin-top: 6px">
        {#each list as s (s.id)}
          <li>
            <span class="tx"><b>{s.thing}</b><small>{s.where}</small></span>
            <button class="pill" onclick={() => edit(s.id)}>{t('spots.edit')}</button>
            <button class="pill" aria-label="{t('thought.remove')}: {s.thing}" onclick={() => removeSpot(s.id)}>✕</button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <form class="card" onsubmit={submit}>
    <label class="field" for="sp-thing">{t('spots.thing')}</label>
    <input id="sp-thing" class="in" bind:value={thing} placeholder={t('spots.thing.ph')} required />
    <label class="field" for="sp-where" style="margin-top: 10px">{t('spots.where')}</label>
    <input id="sp-where" class="in" bind:value={where} placeholder={t('spots.where.ph')} required />
    <button class="big save" type="submit">{editId ? t('spots.update') : t('spots.save')}</button>
  </form>
</div>

<style>
  .tx small {
    font-size: 15px !important;
    color: var(--ink) !important;
  }
</style>
