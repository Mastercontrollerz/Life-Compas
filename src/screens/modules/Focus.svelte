<script lang="ts">
  // Samen focussen (body doubling): spreek met iemand af om tegelijk te werken.
  import BackLink from '../../components/BackLink.svelte';
  import { locale } from '../../lib/i18n';
  import { addWin, app, t } from '../../lib/store.svelte';

  const lengths = [15, 25, 45];
  let minutes = $state(25);
  let buddy = $state('');
  let what = $state('');
  let endsAt = $state<number | null>(null);
  let left = $state(0);
  let invite = $state('');
  let copied = $state(false);
  let finished = $state(false);

  $effect(() => {
    if (endsAt === null) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      left = Math.max(0, Math.round((endsAt! - Date.now()) / 1000));
      if (left === 0) {
        clearInterval(timer);
        navigator.vibrate?.([200, 100, 200]);
      }
    };
    timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  });
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const clock = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });

  async function share() {
    const startAt = Math.ceil(Date.now() / (5 * 60_000)) * 5 * 60_000;
    invite = t('focus.invite', { n: minutes, time: clock(startAt) });
    copied = false;
    try {
      if (navigator.share) {
        await navigator.share({ text: invite });
        return;
      }
      await navigator.clipboard.writeText(invite);
      copied = true;
    } catch {
      // Delen geannuleerd of niet mogelijk: de tekst staat op het scherm.
    }
  }
  function start() {
    finished = false;
    endsAt = Date.now() + minutes * 60_000;
  }
  function done() {
    addWin(buddy.trim() ? t('focus.win.with', { n: minutes, name: buddy.trim() }) : t('focus.win', { n: minutes }));
    endsAt = null;
    finished = true;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('focus.title')}</h1>
  <p class="intro">{t('focus.intro')}</p>

  {#if endsAt !== null}
    <section class="card run">
      <p class="who">{buddy.trim() ? t('focus.with', { name: buddy.trim() }) : t('focus.alone')}</p>
      {#if what.trim()}<p class="what">{what}</p>{/if}
      <p class="clock" role="timer">{mmss(left)}</p>
      <p class="muted">{left > 0 ? t('focus.running') : t('focus.up')}</p>
      <button class="big save" onclick={done}>{t('focus.done')}</button>
      <button class="pill stop" onclick={() => (endsAt = null)}>{t('focus.stop')}</button>
    </section>
  {:else}
    {#if finished}<p class="note-ok" role="status">{t('focus.finished')}</p>{/if}
    <section class="card">
      <label class="field" for="f-buddy">{t('focus.buddy')}</label>
      <input id="f-buddy" class="in" bind:value={buddy} placeholder={t('focus.buddy.ph')} />
      <label class="field gap" for="f-what">{t('focus.what')}</label>
      <input id="f-what" class="in" bind:value={what} placeholder={t('focus.what.ph')} />
      <p class="field gap" id="f-len">{t('focus.length')}</p>
      <div class="len" role="radiogroup" aria-labelledby="f-len">
        {#each lengths as l (l)}
          <button type="button" role="radio" aria-checked={minutes === l} onclick={() => (minutes = l)}>{l} min</button>
        {/each}
      </div>
      <button class="big share" onclick={share}>{t('focus.share')}</button>
      {#if invite}
        <p class="invite">{invite}</p>
        {#if copied}<p class="muted">{t('focus.copied')}</p>{/if}
      {/if}
      <button class="big save" onclick={start}>{t('focus.start')}</button>
    </section>
    <p class="muted" style="margin: 12px 4px 0">{t('focus.tip')}</p>
  {/if}
</div>

<style>
  .gap {
    margin-top: 12px;
  }
  .len {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    margin-top: 6px;
  }
  .len button {
    height: 48px;
    border: 0;
    border-radius: 14px;
    background: var(--chip);
    font-weight: 700;
    font-size: 15px;
  }
  .len [aria-checked='true'] {
    background: var(--ink);
    color: var(--bg);
  }
  .share {
    margin-top: 16px;
    background: var(--chip);
    color: var(--ink);
  }
  .invite {
    margin: 10px 0 0;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--field);
    font-size: 15px;
  }
  .run {
    text-align: center;
  }
  .who {
    margin: 0;
    font-weight: 800;
    color: var(--muted);
  }
  .what {
    margin: 6px 0 0;
    font-size: 18px;
    font-weight: 800;
  }
  .clock {
    margin: 14px 0 0;
    font-size: 64px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  .stop {
    margin-top: 10px;
  }
</style>
