<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { boostList, setBoosts, t } from '../../lib/store.svelte';

  let text = $state('');
  let picked = $state<string | null>(null);
  let list = $derived(boostList());

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBoosts([...list, text]);
    text = '';
  }
  function pick() {
    const options = list.filter((x) => x !== picked);
    picked = options.length ? options[Math.floor(Math.random() * options.length)] : (list[0] ?? null);
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('boost.title')}</h1>
  <p class="intro">{t('boost.intro')}</p>

  <section class="card">
    <button class="big save" style="margin-top: 0" onclick={pick} disabled={!list.length}>{t('boost.pick')}</button>
    {#if picked}<p class="picked" role="status">{t('boost.picked', { item: picked })}</p>{/if}
  </section>

  <section class="card">
    <ul class="list">
      {#each list as x, i (`${i}-${x}`)}
        <li>
          <span class="tx">{x}</span>
          <button class="pill" onclick={() => setBoosts(list.filter((_, j) => j !== i))}>{t('boost.remove')}</button>
        </li>
      {/each}
    </ul>
    <form class="add" style="margin-top: 10px" onsubmit={submit}>
      <label class="sr-only" for="b-in">{t('boost.add')}</label>
      <input id="b-in" class="in" bind:value={text} placeholder={t('boost.add')} required />
      <button type="submit">{t('boost.save')}</button>
    </form>
  </section>
</div>

<style>
  .picked {
    margin: 14px 0 0;
    font-size: 18px;
    font-weight: 800;
    text-align: center;
  }
</style>
