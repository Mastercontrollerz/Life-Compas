<script lang="ts">
  // Agenda: je eigen agenda lezen via een geheime iCal-link. Je agenda wint altijd.
  import { onMount } from 'svelte';
  import BackLink from '../../components/BackLink.svelte';
  import { refreshCalendars } from '../../lib/calendar.svelte';
  import { dayKey } from '../../lib/engine';
  import { locale } from '../../lib/i18n';
  import { addCal, app, removeCal, t } from '../../lib/store.svelte';
  import { hasServer, ownServer } from '../../lib/sync';

  let name = $state('');
  let url = $state('');
  let server = $state<boolean | null>(null);
  let loading = $state(false);
  let help = $state<'google' | 'apple' | null>(null);

  onMount(async () => {
    server = await hasServer(ownServer());
  });

  const day = (ts: number) => new Date(ts).toLocaleDateString(locale(app.settings.lang), { weekday: 'long', day: 'numeric', month: 'long' });
  const time = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });
  let days = $derived.by(() => {
    const map = new Map<string, typeof app.calEvents>();
    for (const e of app.calEvents.slice(0, 60)) {
      const k = dayKey(e.start);
      map.set(k, [...(map.get(k) ?? []), e]);
    }
    return [...map.entries()].slice(0, 7);
  });

  async function submit(ev: SubmitEvent) {
    ev.preventDefault();
    addCal(name, url);
    name = '';
    url = '';
    await reload();
  }
  async function reload() {
    loading = true;
    await refreshCalendars(true);
    loading = false;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('cal.title')}</h1>
  <p class="intro">{t('cal.intro')}</p>

  {#if server === false}
    <section class="card"><p class="muted" style="margin: 0">{t('cal.noserver')}</p></section>
  {/if}

  {#if app.cals.length}
    <section class="card">
      <h2>{t('cal.yours')}</h2>
      <ul class="list">
        {#each app.cals as c (c.id)}
          <li>
            <span class="tx">{c.name}<small>{c.url.replace(/^(https?|webcal):\/\//, '').slice(0, 38)}…</small></span>
            <button class="pill" aria-label="{t('thought.remove')}: {c.name}" onclick={() => removeCal(c.id)}>✕</button>
          </li>
        {/each}
      </ul>
      <button class="pill" style="margin-top: 10px" onclick={reload} disabled={loading}>{loading ? t('cal.loading') : t('cal.reload')}</button>
      {#if app.calError}<p class="muted">{t('cal.error', { error: app.calError })}</p>{/if}
      {#if app.calFetched}<p class="muted">{t('cal.fetched', { time: time(app.calFetched) })}</p>{/if}
    </section>
  {/if}

  {#if days.length}
    <section class="card">
      <h2>{t('cal.next')}</h2>
      {#each days as [k, list] (k)}
        <h3>{day(list[0].start)}</h3>
        <ul class="list">
          {#each list as e, i (`${k}-${i}`)}
            <li><span class="tx">{e.title || t('cal.busy')}<small>{e.allDay ? t('cal.allday') : `${time(e.start)} – ${time(e.end)}`}</small></span></li>
          {/each}
        </ul>
      {/each}
    </section>
  {/if}

  <form class="card" onsubmit={submit}>
    <h2>{t('cal.add')}</h2>
    <label class="field" for="cal-name" style="margin-top: 8px">{t('cal.name')}</label>
    <input id="cal-name" class="in" bind:value={name} placeholder={t('cal.name.ph')} />
    <label class="field" for="cal-url" style="margin-top: 10px">{t('cal.url')}</label>
    <input id="cal-url" class="in" type="url" bind:value={url} placeholder="https://calendar.google.com/…/basic.ics" required />
    <button class="big save" type="submit" disabled={server === false}>{t('cal.save')}</button>
    <div class="how">
      <button type="button" class="pill" aria-expanded={help === 'google'} onclick={() => (help = help === 'google' ? null : 'google')}>{t('cal.how.google')}</button>
      <button type="button" class="pill" aria-expanded={help === 'apple'} onclick={() => (help = help === 'apple' ? null : 'apple')}>{t('cal.how.apple')}</button>
    </div>
    {#if help === 'google'}<ol class="steps">{#each [1, 2, 3, 4] as i (i)}<li>{t(`cal.google.${i}`)}</li>{/each}</ol>{/if}
    {#if help === 'apple'}<ol class="steps">{#each [1, 2, 3] as i (i)}<li>{t(`cal.apple.${i}`)}</li>{/each}</ol>{/if}
    <p class="muted">{t('cal.private')}</p>
  </form>
</div>

<style>
  h3 {
    margin: 14px 0 0;
    font-size: 14px;
    color: var(--muted);
    font-weight: 800;
  }
  .how {
    display: flex;
    gap: 8px;
    margin-top: 12px;
    flex-wrap: wrap;
  }
  .steps {
    margin: 10px 0 0;
    padding-left: 20px;
    display: grid;
    gap: 6px;
    font-size: 14px;
  }
</style>
