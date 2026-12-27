<script lang="ts">
  // Seintje van een vriend: vraag iemand die je vertrouwt om je op een moment een duwtje te geven.
  import BackLink from '../../components/BackLink.svelte';
  import { addNudge, app, doneNudge, removeNudge, t } from '../../lib/store.svelte';

  let who = $state('');
  let what = $state('');
  let when = $state('10:00');
  let sent = $state('');

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    const n = addNudge(who, what, when);
    if (!n) return;
    const msg = n.who ? t('nudge.msg.name', { name: n.who, what: n.what, when: n.when }) : t('nudge.msg', { what: n.what, when: n.when });
    sent = msg;
    what = '';
    try {
      if (navigator.share) await navigator.share({ text: msg });
      else await navigator.clipboard.writeText(msg);
    } catch {
      // Delen geannuleerd: de tekst staat op het scherm.
    }
  }
  let open = $derived(app.nudges.filter((x) => !x.done));
  let done = $derived(app.nudges.filter((x) => x.done).slice(0, 5));
</script>

<div class="mod">
  <BackLink />
  <h1>{t('nudge.title')}</h1>
  <p class="intro">{t('nudge.intro')}</p>

  <form class="card" onsubmit={submit}>
    <label class="field" for="nd-what">{t('nudge.what')}</label>
    <input id="nd-what" class="in" bind:value={what} placeholder={t('nudge.what.ph')} required />
    <div class="two">
      <label class="field">{t('nudge.who')}<input bind:value={who} placeholder={t('nudge.who.ph')} /></label>
      <label class="field">{t('nudge.when')}<input type="time" bind:value={when} required /></label>
    </div>
    <button class="big save" type="submit">{t('nudge.ask')}</button>
    {#if sent}<p class="sent">{sent}</p><p class="muted">{t('nudge.sent')}</p>{/if}
  </form>

  {#if open.length}
    <section class="card">
      <h2>{t('nudge.open')}</h2>
      <ul class="list">
        {#each open as n (n.id)}
          <li>
            <span class="tx">{n.what}<small>{n.who ? `${n.who} · ` : ''}{n.when}</small></span>
            <button class="pill" onclick={() => doneNudge(n.id)}>{t('nudge.done')}</button>
            <button class="pill" aria-label="{t('thought.remove')}: {n.what}" onclick={() => removeNudge(n.id)}>✕</button>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
  {#if done.length}
    <section class="card">
      <h2>{t('nudge.donelist')}</h2>
      <ul class="list">
        {#each done as n (n.id)}
          <li><span class="tx">✓ {n.what}<small>{n.who}</small></span></li>
        {/each}
      </ul>
    </section>
  {/if}
</div>

<style>
  .sent {
    margin: 12px 0 0;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--field);
    font-size: 15px;
  }
</style>
