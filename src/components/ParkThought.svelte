<script lang="ts">
  // Snel een gedachte parkeren zonder je taak te verlaten.
  import { addThought, t } from '../lib/store.svelte';

  let open = $state(false);
  let text = $state('');
  let ok = $state(false);

  function submit(e: SubmitEvent) {
    e.preventDefault();
    addThought(text);
    text = '';
    open = false;
    ok = true;
  }
</script>

{#if open}
  <form class="park" onsubmit={submit}>
    <label class="sr-only" for="park-in">{t('thought.input')}</label>
    <!-- svelte-ignore a11y_autofocus -->
    <input id="park-in" bind:value={text} placeholder={t('thought.input')} autofocus required />
    <button type="submit">{t('thought.park')}</button>
  </form>
{:else}
  <button class="link" onclick={() => ((open = true), (ok = false))}>💭 {t('thought.quick')}</button>
  {#if ok}<p class="ok" role="status">{t('thought.parked')}</p>{/if}
{/if}

<style>
  .link {
    display: block;
    margin: 12px auto 0;
    border: 0;
    background: none;
    color: var(--muted);
    font-size: 14px;
    font-weight: 700;
    text-decoration: underline;
    min-height: 44px;
  }
  .park {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .park input {
    flex: 1;
    min-width: 0;
    height: 48px;
    padding: 0 14px;
    border: 1px solid var(--field-line);
    border-radius: 14px;
    background: var(--field);
    color: var(--ink);
    font-size: 16px;
  }
  .park button {
    height: 48px;
    padding: 0 16px;
    border: 0;
    border-radius: 14px;
    background: var(--ink);
    color: var(--bg);
    font-weight: 800;
  }
  .ok {
    margin: 4px 0 0;
    text-align: center;
    font-size: 13px;
    color: var(--muted);
  }
</style>
