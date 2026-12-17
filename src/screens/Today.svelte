<script lang="ts">
  import Compass from '../components/Compass.svelte';
  import WhatNow from '../components/WhatNow.svelte';
  import Inbox from '../components/Inbox.svelte';
  import Rest from '../components/Rest.svelte';
  import type { DirectionId } from '../lib/directions';
  import { daypart, levels } from '../lib/engine';
  import { dateLabel } from '../lib/i18n';
  import { app, t } from '../lib/store.svelte';

  let { now }: { now: number } = $props();
  let chosen = $state<DirectionId | null>(null);
  let active = $state<DirectionId | null>(null);
  let rest = $state(false);
  let lv = $derived(levels(app.engine, now));
</script>

<header>
  <div>
    <p class="date">{dateLabel(app.settings.lang, now)}</p>
    <h1>{t(`greet.${daypart(now)}`)}</h1>
  </div>
  <button class="round" aria-label={t('rest')} onclick={() => (rest = true)}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" /></svg>
    {t('rest.short')}
  </button>
</header>

<Compass levels={lv} {active} {chosen} onpick={(id) => (chosen = chosen === id ? null : id)} />

<div class="gap"></div>
<WhatNow bind:chosen bind:active {now} />
<div class="gap"></div>
<Inbox />
<Rest bind:open={rest} />

<style>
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
  .gap {
    height: 12px;
  }
</style>
