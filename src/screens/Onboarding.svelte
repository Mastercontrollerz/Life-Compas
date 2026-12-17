<script lang="ts">
  import type { Lang } from '../lib/i18n';
  import { app, save, setProfile, t, type Profile, type Theme } from '../lib/store.svelte';

  let { onlook }: { onlook: () => void } = $props();

  const steps = ['welcome', 'partner', 'south', 'work', 'look', 'ready'] as const;
  let i = $state(0);
  let step = $derived(steps[i]);

  // Werktijden: standaard ma tot vr, 9:00 tot 17:00.
  let hasWork = $state(app.profile.work !== null || !app.profile.onboarded);
  let days = $state<number[]>(app.profile.work?.days ?? [0, 1, 2, 3, 4]);
  const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const toMin = (v: string) => {
    const [h, m] = v.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  let from = $state(hhmm(app.profile.work?.from ?? 540));
  let to = $state(hhmm(app.profile.work?.to ?? 1020));

  const weekdays = $derived(
    Array.from({ length: 7 }, (_, d) =>
      new Date(2026, 0, 5 + d).toLocaleDateString(app.settings.lang === 'nl' ? 'nl-NL' : 'en-GB', { weekday: 'short' })
    )
  );

  function next() {
    if (step === 'work') setProfile({ work: hasWork && days.length ? { days: [...days].sort(), from: toMin(from), to: toMin(to) } : null });
    if (i < steps.length - 1) i++;
    else finish();
  }
  function finish() {
    setProfile({ onboarded: true });
    location.hash = '#vandaag';
  }
  function setLang(l: Lang) {
    app.settings.lang = l;
    save();
  }
  function setTheme(th: Theme) {
    app.settings.theme = th;
    save();
    onlook();
  }
  const pick = <K extends keyof Profile>(k: K, v: Profile[K]) => setProfile({ [k]: v } as Partial<Profile>);
  function toggleDay(d: number) {
    days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d];
  }
</script>

<div class="ob" role="dialog" aria-modal="true" aria-labelledby="ob-title">
  <div class="inner">
    <div class="dots" aria-hidden="true">
      {#each steps as _, k (k)}<span class:on={k <= i}></span>{/each}
    </div>

    {#if step === 'welcome'}
      <img src="./icon.svg" alt="" width="88" height="88" />
      <h1 id="ob-title">{t('ob.welcome.title')}</h1>
      <p>{t('ob.welcome.text')}</p>
      <p class="label">{t('ob.lang')}</p>
      <div class="opts row">
        <button aria-pressed={app.settings.lang === 'nl'} onclick={() => setLang('nl')}>Nederlands</button>
        <button aria-pressed={app.settings.lang === 'en'} onclick={() => setLang('en')}>English</button>
      </div>
    {:else if step === 'partner'}
      <h1 id="ob-title">{t('ob.partner.title')}</h1>
      <p>{t('ob.partner.text')}</p>
      <div class="opts">
        <button aria-pressed={app.profile.partner} onclick={() => pick('partner', true)}>{t('ob.partner.yes')}</button>
        <button aria-pressed={!app.profile.partner} onclick={() => pick('partner', false)}>{t('ob.partner.no')}</button>
      </div>
    {:else if step === 'south'}
      <h1 id="ob-title">{t('ob.south.title')}</h1>
      <p>{t('ob.south.text')}</p>
      <div class="opts">
        {#each ['werk', 'hobby', 'beide'] as const as o (o)}
          <button aria-pressed={app.profile.south === o} onclick={() => pick('south', o)}>{t(`ob.south.${o}`)}</button>
        {/each}
      </div>
    {:else if step === 'work'}
      <h1 id="ob-title">{t('ob.work.title')}</h1>
      <p>{t('ob.work.text')}</p>
      {#if hasWork}
        <p class="label">{t('ob.work.days')}</p>
        <div class="days">
          {#each weekdays as wd, d (d)}
            <button aria-pressed={days.includes(d)} onclick={() => toggleDay(d)}>{wd}</button>
          {/each}
        </div>
        <div class="times">
          <label>{t('ob.work.from')} <input type="time" bind:value={from} /></label>
          <label>{t('ob.work.to')} <input type="time" bind:value={to} /></label>
        </div>
      {/if}
      <div class="opts">
        <button aria-pressed={!hasWork} onclick={() => (hasWork = !hasWork)}>{t('ob.work.none')}</button>
      </div>
    {:else if step === 'look'}
      <h1 id="ob-title">{t('ob.look.title')}</h1>
      <div class="opts">
        {#each ['auto', 'licht', 'donker'] as const as th (th)}
          <button aria-pressed={app.settings.theme === th} onclick={() => setTheme(th)}>{t(`jij.theme.${th}`)}</button>
        {/each}
      </div>
    {:else}
      <h1 id="ob-title">{t('ob.ready.title')}</h1>
      <p>{t('ob.ready.text')}</p>
    {/if}

    <div class="nav">
      {#if i > 0}
        <button class="pill" onclick={() => i--}>{t('ob.back')}</button>
      {:else}
        <button class="pill" onclick={finish}>{t('ob.skip')}</button>
      {/if}
      <button class="big next" onclick={next}>{step === 'ready' ? t('ob.done') : t('ob.next')}</button>
    </div>
  </div>
</div>

<style>
  .ob {
    position: fixed;
    inset: 0;
    z-index: 20;
    background: var(--bg);
    overflow-y: auto;
  }
  .inner {
    max-width: 440px;
    min-height: 100%;
    margin: 0 auto;
    padding: calc(28px + env(safe-area-inset-top)) 24px calc(28px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
  }
  .dots {
    display: flex;
    gap: 6px;
    margin-bottom: 28px;
  }
  .dots span {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    background: var(--chip);
  }
  .dots span.on {
    background: var(--zelfzorg);
  }
  img {
    margin-bottom: 12px;
    border-radius: 20px;
  }
  h1 {
    margin: 0;
    font-size: 30px;
    line-height: 1.15;
    font-weight: 800;
  }
  p {
    margin: 10px 0 0;
    font-size: 17px;
    color: var(--muted);
  }
  .label {
    margin-top: 24px;
    font-size: 14px;
    font-weight: 700;
  }
  .opts {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 20px;
  }
  .opts.row {
    flex-direction: row;
    margin-top: 8px;
  }
  .opts button,
  .days button {
    min-height: 52px;
    flex: 1;
    border: 1.5px solid var(--line);
    border-radius: 18px;
    background: var(--card);
    font-size: 16px;
    font-weight: 700;
    text-align: left;
    padding: 0 18px;
  }
  .opts.row button {
    text-align: center;
  }
  [aria-pressed='true'] {
    border-color: var(--ink) !important;
    box-shadow: inset 0 0 0 1.5px var(--ink);
  }
  .days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
    margin-top: 8px;
  }
  .days button {
    min-height: 44px;
    padding: 0;
    text-align: center;
    font-size: 13px;
    border-radius: 12px;
  }
  .times {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .times label {
    flex: 1;
    font-size: 14px;
    color: var(--muted);
    font-weight: 700;
  }
  .times input {
    display: block;
    width: 100%;
    height: 48px;
    margin-top: 4px;
    padding: 0 12px;
    border: 1px solid var(--field-line);
    border-radius: 14px;
    background: var(--field);
    font-size: 16px;
  }
  .nav {
    margin-top: auto;
    padding-top: 28px;
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .nav .pill {
    height: 52px;
    border-radius: 26px;
  }
  .next {
    flex: 1;
    background: var(--ink);
    color: var(--bg);
  }
</style>
