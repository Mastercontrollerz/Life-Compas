<script lang="ts">
  // Relatie-check-in: één keer per week even stilstaan bij jullie samen.
  import { untrack } from 'svelte';
  import BackLink from '../../components/BackLink.svelte';
  import { locale } from '../../lib/i18n';
  import { app, dirName, reviewKey, saveRelation, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let key = $derived(reviewKey(now));
  const saved = untrack(() => app.relation[reviewKey(now)]);
  let score = $state(saved?.score ?? 0);
  let thanks = $state(saved?.thanks ?? '');
  let more = $state(saved?.more ?? '');
  let ok = $state(false);
  let shared = $state(false);
  let past = $derived(Object.entries(app.relation).filter(([k]) => k !== key).sort(([a], [b]) => b.localeCompare(a)).slice(0, 6));
  const fmt = (k: string) => new Date(`${k}T12:00`).toLocaleDateString(locale(app.settings.lang), { day: 'numeric', month: 'long' });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    saveRelation(key, { score, thanks, more });
    ok = true;
  }
  async function share() {
    const msg = [thanks && t('rel.msg.thanks', { text: thanks }), more && t('rel.msg.more', { text: more })].filter(Boolean).join(' ');
    if (!msg) return;
    try {
      if (navigator.share) await navigator.share({ text: msg });
      else await navigator.clipboard.writeText(msg);
      shared = true;
    } catch {
      // Niet gedeeld.
    }
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('rel.title')}</h1>
  <p class="intro">{t('rel.intro', { dir: dirName('geliefde').toLowerCase() })}</p>

  <form class="card" onsubmit={submit}>
    <p class="field" id="rel-score">{t('rel.score')}</p>
    <div class="pills" role="radiogroup" aria-labelledby="rel-score">
      {#each [1, 2, 3, 4, 5] as m (m)}
        <button type="button" role="radio" aria-checked={score === m} onclick={() => (score = m)}>{t(`ci.mood.${m}`)}</button>
      {/each}
    </div>
    <label class="field" for="rel-thanks" style="margin-top: 12px">{t('rel.thanks')}</label>
    <input id="rel-thanks" class="in" bind:value={thanks} />
    <label class="field" for="rel-more" style="margin-top: 12px">{t('rel.more')}</label>
    <input id="rel-more" class="in" bind:value={more} />
    <button class="big save" type="submit" disabled={!score}>{t('review.save')}</button>
    {#if ok}<p class="note-ok" role="status">{t('rel.saved')}</p>{/if}
    {#if thanks || more}
      <button type="button" class="pill share" onclick={share}>{t('rel.share')}</button>
      {#if shared}<p class="muted">{t('focus.copied')}</p>{/if}
    {/if}
  </form>

  {#each past as [k, r] (k)}
    <article class="card">
      <h2>{t('review.of', { date: fmt(k) })} · {t(`ci.mood.${r.score}`)}</h2>
      {#if r.thanks}<p class="muted">{t('rel.thanks')}: {r.thanks}</p>{/if}
      {#if r.more}<p class="muted">{t('rel.more')}: {r.more}</p>{/if}
    </article>
  {/each}
</div>

<style>
  .share {
    display: block;
    margin: 10px auto 0;
  }
</style>
