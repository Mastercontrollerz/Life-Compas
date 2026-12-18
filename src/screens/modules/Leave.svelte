<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { leaveChecked } from '../../lib/modules/small';
  import { addTrip, app, leaveList, removeTrip, resetLeave, setHome, setLeaveItems, t, toggleLeave } from '../../lib/store.svelte';
  import { locale } from '../../lib/i18n';
  import { driveMinutes, geocode, leaveAt, mapsLink, realisticMinutes, wazeLink } from '../../lib/trip';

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
  // ---- Vertrekseintje ----
  const pad = (n: number) => String(n).padStart(2, '0');
  const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });
  const dayLabel = (ts: number) => new Date(ts).toLocaleDateString(locale(app.settings.lang), { weekday: 'short', day: 'numeric', month: 'short' });

  let homeText = $state('');
  let changingHome = $state(false);
  let where = $state('');
  let title = $state('');
  let date = $state(ymd(new Date()));
  let time = $state('');
  let buffer = $state(10);
  let busy = $state(false);
  let error = $state('');

  let trips = $derived(app.trips.filter((x) => x.arrive > now - 60 * 60_000));
  // Afspraken met een plaats in de komende 2 dagen, die nog geen rit hebben.
  let fromCal = $derived(
    app.calEvents
      .filter((e) => e.location && !e.allDay && e.start > now && e.start < now + 2 * 86_400_000)
      .filter((e) => !app.trips.some((x) => x.arrive === e.start))
      .slice(0, 4)
  );

  async function run(fn: () => Promise<void>) {
    busy = true;
    error = '';
    try {
      await fn();
    } catch {
      error = t('trip.err.net');
    } finally {
      busy = false;
    }
  }

  function saveHome(e: SubmitEvent) {
    e.preventDefault();
    run(async () => {
      const p = await geocode(homeText, app.settings.lang);
      if (!p) {
        error = t('trip.err.notfound');
        return;
      }
      setHome(p);
      changingHome = false;
      homeText = '';
    });
  }

  function useEvent(ev: { title: string; start: number; location?: string }) {
    where = ev.location ?? '';
    title = ev.title;
    const d = new Date(ev.start);
    date = ymd(d);
    time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function plan(e: SubmitEvent) {
    e.preventDefault();
    const [y, mo, d] = date.split('-').map(Number);
    const [h, mi] = time.split(':').map(Number);
    const arrive = new Date(y, mo - 1, d, h, mi).getTime();
    if (!(arrive > Date.now())) {
      error = t('trip.err.past');
      return;
    }
    run(async () => {
      const to = await geocode(where, app.settings.lang);
      if (!to) {
        error = t('trip.err.notfound');
        return;
      }
      const drive = await driveMinutes(app.home!, to);
      addTrip({ title: title.trim() || to.label.split(',')[0], to, arrive, drive, buffer });
      where = '';
      title = '';
      time = '';
    });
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

  <section class="card trip" aria-labelledby="trip-h">
    <h2 id="trip-h">{t('trip.title')}</h2>
    {#if !app.home || changingHome}
      <form onsubmit={saveHome}>
        <label class="field" for="tr-home">{t('trip.home')}</label>
        <input id="tr-home" class="in" bind:value={homeText} placeholder={t('trip.home.ph')} autocomplete="street-address" required />
        <button class="big save" type="submit" disabled={busy}>{busy ? t('cal.loading') : t('trip.home.save')}</button>
      </form>
    {:else}
      {#each trips as tr (tr.id)}
        {@const leave = leaveAt(tr)}
        <div class="trip-item">
          <p class="tt">{tr.title} · {dayLabel(tr.arrive)} {hm(tr.arrive)}</p>
          <p class="leave-at">{t('trip.leave', { time: hm(leave) })}</p>
          <p class="muted small">{t('trip.calc', { drive: realisticMinutes(tr.drive), buffer: tr.buffer })} · {tr.to.label}</p>
          <div class="row">
            <a class="pill" href={wazeLink(tr.to)} target="_blank" rel="noopener">{t('trip.waze')}</a>
            <a class="pill" href={mapsLink(tr.to)} target="_blank" rel="noopener">{t('trip.maps')}</a>
            <button class="pill" aria-label="{t('thought.remove')}: {tr.title}" onclick={() => removeTrip(tr.id)}>✕</button>
          </div>
        </div>
      {:else}
        <p class="muted" style="margin-top: 0">{t('trip.none')}</p>
      {/each}

      {#if fromCal.length}
        <p class="field">{t('trip.fromcal')}</p>
        <div class="chips">
          {#each fromCal as ev (ev.start + ev.title)}
            <button class="pill" onclick={() => useEvent(ev)}>{ev.title || t('cal.busy')} · {hm(ev.start)}</button>
          {/each}
        </div>
      {/if}

      <form onsubmit={plan}>
        <label class="field" for="tr-where">{t('trip.where')}</label>
        <input id="tr-where" class="in" bind:value={where} placeholder={t('trip.where.ph')} required />
        <label class="field" for="tr-what">{t('trip.what')}</label>
        <input id="tr-what" class="in" bind:value={title} placeholder={t('trip.what.ph')} />
        <div class="two">
          <label class="field">{t('partner.date')}<input type="date" bind:value={date} required /></label>
          <label class="field">{t('trip.arrive')}<input type="time" bind:value={time} required /></label>
        </div>
        <label class="field" for="tr-buf">{t('trip.buffer')}</label>
        <select id="tr-buf" class="in" bind:value={buffer}>
          {#each [5, 10, 15, 20, 30] as b (b)}<option value={b}>{t('now.min', { n: b })}</option>{/each}
        </select>
        <button class="big save" type="submit" disabled={busy}>{busy ? t('cal.loading') : t('trip.plan')}</button>
      </form>
      <p class="muted small">{t('trip.from', { place: app.home.label })} <button class="link" onclick={() => (changingHome = true)}>{t('trip.home.change')}</button></p>
    {/if}
    {#if error}<p class="err" role="alert">{error}</p>{/if}
    <p class="muted small">{t('trip.privacy')}</p>
  </section>

  <h2 class="sub">{t('trip.checklist')}</h2>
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
  .trip h2 {
    margin: 0 0 10px;
    font-size: 18px;
  }
  .sub {
    margin: 18px 4px 10px;
    font-size: 18px;
  }
  .trip-item {
    padding: 12px 14px;
    margin-bottom: 10px;
    border-radius: 18px;
    background: var(--chip);
  }
  .trip-item p {
    margin: 0;
  }
  .tt {
    font-weight: 700;
  }
  .leave-at {
    font-size: 22px;
    font-weight: 800;
    margin: 2px 0 !important;
  }
  .trip-item .row a {
    flex: 1;
    display: grid;
    place-items: center;
    text-decoration: none;
    color: var(--ink);
    background: var(--card);
    white-space: nowrap;
    padding: 0 10px;
  }
  .trip-item .row button {
    background: var(--card);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 6px;
  }
  .trip form .field {
    margin-top: 10px;
  }
  .small {
    font-size: 13px;
  }
  .link {
    border: 0;
    background: none;
    padding: 0;
    color: inherit;
    font: inherit;
    text-decoration: underline;
  }
  .err {
    color: var(--geliefde-ink, #c0392b);
    font-weight: 700;
  }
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
