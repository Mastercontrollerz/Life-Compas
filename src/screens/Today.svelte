<script lang="ts">
  import Compass from '../components/Compass.svelte';
  import WhatNow from '../components/WhatNow.svelte';
  import Inbox from '../components/Inbox.svelte';
  import Rest from '../components/Rest.svelte';
  import EnergyButton from '../components/EnergyButton.svelte';
  import Sheet from '../components/Sheet.svelte';
  import type { DirectionId } from '../lib/directions';
  import { dayKey, daypart, levels } from '../lib/engine';
  import { dateLabel } from '../lib/i18n';
  import { app, modOn, reviewKey, save, session, softRestart, t, welcomeSeen } from '../lib/store.svelte';
  import { AWAY_DAYS } from '../lib/modules/more';
  import { compareVersions } from '../lib/changelog';

  let { now }: { now: number } = $props();
  let chosen = $state<DirectionId | null>(null);
  let active = $state<DirectionId | null>(null);
  let rest = $state(false);
  let explain = $state(false);
  let lv = $derived(levels(app.engine, now));
  function seen() {
    app.settings.seenVersion = __APP_VERSION__;
    save();
  }
</script>

<header>
  <div>
    <p class="date">{dateLabel(app.settings.lang, now)}</p>
    <h1>{t(`greet.${daypart(now)}`)}</h1>
  </div>
  <div class="tools">
  <EnergyButton />
  <button class="round" aria-label={t('rest')} onclick={() => (rest = true)}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" /></svg>
    {t('rest.short')}
  </button>
  </div>
</header>

<Compass levels={lv} {active} {chosen} onpick={(id) => (chosen = chosen === id ? null : id)} />
<p class="steps-line">
  {t('steps.line')}
  <button class="more" onclick={() => (explain = true)}>{t('steps.more')}</button>
</p>
<Sheet bind:open={explain} title={t('steps.title')}>
  <p class="ex">{t('steps.p1')}</p>
  <p class="ex">{t('steps.p2')}</p>
  <p class="ex">{t('steps.p3')}</p>
</Sheet>

<div class="gap"></div>
{#if compareVersions(__APP_VERSION__, app.settings.seenVersion ?? __APP_VERSION__) > 0}
  <div class="evening news">
    <span>
      <b>{t('up.updated', { v: __APP_VERSION__ })}</b>
      <small><a href="#jij" onclick={seen}>{t('up.updated.see')}</a></small>
    </span>
    <button class="go" onclick={seen}>{t('up.dismiss')}</button>
  </div>
  <div class="gap"></div>
{/if}
{#if daypart(now) === 'avond' && new Date(now).getHours() >= 19 && !app.checkins[dayKey(now)]}
  <a class="evening" href="#checkin">
    <span>
      <b>{t('ci.open')}</b>
      <small>{t('ci.open.text')}</small>
    </span>
    <span class="go">{t('ci.open.go')}</span>
  </a>
  <div class="gap"></div>
{/if}
{#if session.away >= AWAY_DAYS && app.welcomed !== dayKey(now)}
  <div class="evening welcome">
    <span>
      <b>{t('welcome.title')}</b>
      <small>{t('welcome.text', { n: session.away })}</small>
      <span class="wbtns">
        <button class="go" onclick={() => softRestart()}>{t('welcome.fresh')}</button>
        <button class="go ghost" onclick={() => welcomeSeen()}>{t('welcome.keep')}</button>
      </span>
    </span>
  </div>
  <div class="gap"></div>
{/if}
{#if !app.settings.calm && modOn('ochtend') && daypart(now) === 'ochtend' && new Date(now).getHours() >= 5 && app.morningSeen !== dayKey(now)}
  <a class="evening" href="#ochtend">
    <span>
      <b>{t('morning.open')}</b>
      <small>{t('morning.open.text')}</small>
    </span>
    <span class="go">{t('morning.open.go')}</span>
  </a>
  <div class="gap"></div>
{/if}
{#if !app.settings.calm && modOn('terugblik') && new Date(now).getDay() === 0 && new Date(now).getHours() >= 16 && !app.reviews[reviewKey(now)]}
  <a class="evening" href="#terugblik">
    <span>
      <b>{t('review.open')}</b>
      <small>{t('review.open.text')}</small>
    </span>
    <span class="go">{t('ci.open.go')}</span>
  </a>
  <div class="gap"></div>
{/if}
<WhatNow bind:chosen bind:active {now} />
<div class="gap"></div>
<Inbox />
<Rest bind:open={rest} />

<style>
  .wbtns {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }
  .ghost {
    background: var(--chip) !important;
    color: var(--ink) !important;
  }
  .welcome > span {
    display: block;
  }
  .welcome .go {
    border: 0;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0;
  }
  .date {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  h1 {
    margin: 2px 0 0;
    font-size: 26px;
    font-weight: 800;
  }
  .round {
    height: 44px;
    padding: 0 16px 0 14px;
    gap: 6px;
    font-size: 15px;
    font-weight: 700;
    border-radius: 22px;
    border: 0;
    background: var(--chip);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .steps-line {
    margin: 4px 0 0;
    text-align: center;
    font-size: 13px;
    color: var(--muted);
  }
  .more {
    border: 0;
    background: none;
    padding: 6px 4px;
    font-size: 13px;
    font-weight: 800;
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .ex {
    margin: 10px 0 0;
    font-size: 16px;
    line-height: 1.5;
    color: var(--muted);
  }
  .tools {
    display: flex;
    gap: 8px;
  }
  .evening {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px 14px 20px;
    border-radius: 22px;
    background: var(--card);
    box-shadow: var(--card-shadow);
    border: 1.5px solid var(--vrienden);
    color: var(--ink);
    text-decoration: none;
  }
  .evening span:first-child {
    flex: 1;
  }
  .evening b {
    display: block;
    font-weight: 800;
  }
  .evening small {
    color: var(--muted);
    font-size: 14px;
  }
  .news {
    border-color: var(--zelfzorg);
  }
  .news a {
    color: inherit;
  }
  .news .go {
    border: 0;
    background: var(--zelfzorg);
  }
  .go {
    height: 40px;
    padding: 0 14px;
    border-radius: 20px;
    background: var(--vrienden);
    color: var(--on-accent);
    font-weight: 800;
    display: flex;
    align-items: center;
  }
  .gap {
    height: 12px;
  }
</style>
