<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { leaveChecked } from '../../lib/modules/small';
  import { app, leaveList, resetLeave, setLeaveItems, t, toggleLeave } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let list = $derived(leaveList());
  let checked = $derived(leaveChecked(app.leave.checked, now));
  let left = $derived(list.filter((x) => !checked.has(x)).length);
  let editing = $state(false);
  let draft = $state('');

  function edit() {
    draft = list.join('\n');
    editing = true;
  }
  function saveList(e: SubmitEvent) {
    e.preventDefault();
    setLeaveItems(draft.split('\n'));
    editing = false;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('leave.title')}</h1>
  <p class="intro">{t('leave.intro')}</p>

  {#if editing}
    <form class="card" onsubmit={saveList}>
      <label class="field" for="lv-edit">{t('leave.editHint')}</label>
      <textarea id="lv-edit" rows="6" bind:value={draft}></textarea>
      <button class="big save" type="submit">{t('leave.save')}</button>
    </form>
  {:else}
    <section class="card">
      <p class="status" role="status">{left === 0 ? t('leave.all') : t('leave.left', { n: left })}</p>
      <div class="items">
        {#each list as x (x)}
          <button class="item" class:on={checked.has(x)} aria-pressed={checked.has(x)} onclick={() => toggleLeave(x)}>
            <span class="box" aria-hidden="true">{checked.has(x) ? '✓' : ''}</span>{x}
          </button>
        {/each}
      </div>
      <div class="row">
        <button class="pill" onclick={resetLeave}>{t('leave.reset')}</button>
        <button class="pill" onclick={edit}>{t('leave.edit')}</button>
      </div>
    </section>
  {/if}
</div>

<style>
  .status {
    margin: 0 0 10px;
    font-size: 18px;
    font-weight: 800;
  }
  .items {
    display: grid;
    gap: 8px;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 60px;
    padding: 0 14px;
    border: 0;
    border-radius: 18px;
    background: var(--chip);
    font-size: 18px;
    font-weight: 700;
    color: var(--ink);
    text-align: left;
  }
  .item.on {
    background: color-mix(in srgb, var(--zelfzorg) 22%, var(--chip));
  }
  .box {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 2px solid var(--zelfzorg);
    display: grid;
    place-items: center;
    font-size: 16px;
  }
  .on .box {
    background: var(--zelfzorg);
    color: var(--on-accent);
  }
  .row {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
</style>
