<script lang="ts">
  // Huishouden: elk klusje heeft zijn eigen ritme. Kompas toont wat aan de beurt is.
  import BackLink from '../../components/BackLink.svelte';
  import { overdue } from '../../lib/modules/home';
  import { addChore, choreList, doneChore, removeChore, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let list = $derived([...choreList()].sort((a, b) => overdue(b, now) - overdue(a, now)));
  let editing = $state(false);
  let title = $state('');
  let every = $state(7);

  const status = (n: number, every: number) =>
    n > 0 ? t('house.late', { n }) : n === 0 ? t('house.now') : n === -1 ? t('house.tomorrow') : t('house.in', { n: -n, every });
  function submit(e: SubmitEvent) {
    e.preventDefault();
    addChore(title, Number(every));
    title = '';
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('house.title')}</h1>
  <p class="intro">{t('house.intro')}</p>

  <section class="card">
    <ul class="list">
      {#each list as c (c.id)}
        {@const n = overdue(c, now)}
        <li class:due={n >= 0}>
          <span class="tx">{c.title}<small>{status(n, c.every)} · {c.every === 1 ? t('house.daily') : t('house.every', { n: c.every })}</small></span>
          {#if editing}
            <button class="pill" aria-label="{t('thought.remove')}: {c.title}" onclick={() => removeChore(c.id)}>✕</button>
          {:else}
            <button class="pill" onclick={() => doneChore(c.id)}>{t('house.done')}</button>
          {/if}
        </li>
      {/each}
    </ul>
    <button class="pill edit" onclick={() => (editing = !editing)}>{editing ? t('house.ready') : t('house.edit')}</button>
  </section>

  {#if editing}
    <form class="card" onsubmit={submit}>
      <div class="two" style="margin-top: 0">
        <label class="field">{t('house.new')}<input bind:value={title} placeholder={t('house.new.ph')} required /></label>
        <label class="field">{t('house.days')}<input type="number" min="1" max="90" bind:value={every} required /></label>
      </div>
      <button class="big save" type="submit">{t('house.add')}</button>
    </form>
  {/if}
</div>

<style>
  .due .tx {
    font-weight: 800;
  }
  .edit {
    display: block;
    margin: 12px auto 0;
  }
</style>
