<script lang="ts">
  import { untrack } from 'svelte';
  import { STEPS, type DirectionId } from '../lib/directions';
  import { atWork, dayKey, dayStart, levels, markDone, pick, postpone, type Candidate, type Pick } from '../lib/engine';
  import { medCandidates } from '../lib/modules/meds';
  import { shortOnSleep } from '../lib/modules/sleep';
  import { boostList, choreList, markChore, markContacted, setPause, toggleMeal, markTogether, setSenses, stopWait, takeDose, tickHabit } from '../lib/store.svelte';
  import { peopleCandidates } from '../lib/modules/more';
  import { busyNow, minutesToNext } from '../lib/ical';
  import { billCandidate, choreCandidate, foodCandidate, paused, type Meal } from '../lib/modules/home';
  import { habitCandidate, placeCandidate, togetherCandidate, waitMinutes } from '../lib/modules/extra';
  import { locale } from '../lib/i18n';
  import { boostCandidate, overloaded } from '../lib/modules/small';
  import { setRough } from '../lib/store.svelte';
  import { app, modOn, save, t, dirName } from '../lib/store.svelte';
  import { taskCandidates } from '../lib/tasks';
  import { nextTrip, wazeLink } from '../lib/trip';

  let {
    chosen = $bindable(null),
    active = $bindable(null),
    now
  }: { chosen: DirectionId | null; active: DirectionId | null; now: number } = $props();

  type Mode = 'suggest' | 'busy' | 'done';
  let mode = $state<Mode>('suggest');
  let skip = $state<string[]>([]);
  let current = $state<Pick | null>(null);
  let note = $state('');

  // Even iets kleins tijdens het werk, op eigen verzoek.
  let workAnyway = $state(false);
  let key = $derived(dayKey(now));
  let full = $derived(overloaded(app.senses, now));
  let waitLeft = $derived(waitMinutes(app.wait, now));
  let isPaused = $derived(paused(app.pause, now));
  let rough = $derived(!!app.rough[key] || full);
  let working = $derived(atWork(app.profile.work, now) && !workAnyway);
  // Je eigen agenda wint altijd: tijdens een afspraak stelt Kompas niets voor.
  let calBusy = $derived(workAnyway ? null : busyNow(app.calEvents, now));
  // Vertrekseintje: een half uur op voorhand.
  let trip = $derived.by(() => {
    const n = modOn('vertrek') ? nextTrip(app.trips, now) : null;
    return n && n.minutes <= 30 ? n : null;
  });
  const hm = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });

  /** Extra kandidaten: medicatie op tijd, stapjes van taken en een slaaptip. */
  function extras(): Candidate[] {
    const nowTs = Date.now();
    const k = dayKey(nowTs);
    // Modules die je uitzette, geven ook geen voorstellen.
    const list = [...(modOn('medicatie') ? medCandidates(app.meds, app.medLog, k, nowTs) : []), ...(modOn('taken') ? taskCandidates(app.tasks, k) : [])];
    const boost = modOn('oppeppers') ? boostCandidate(boostList(), app.energy[k], !!app.rough[k], Math.floor(dayStart(nowTs) / 86_400_000)) : null;
    if (boost) list.push(boost);
    const together = modOn('samen') ? togetherCandidate(app.together, nowTs) : null;
    if (together) list.push(together);
    const place = modOn('plekjes') ? placeCandidate(app.places, !!app.rough[k] || overloaded(app.senses, nowTs), Math.floor(dayStart(nowTs) / 86_400_000)) : null;
    if (place) list.push({ ...place, title: t('places.go', { name: place.title! }) });
    const habit = modOn('gewoonte') ? habitCandidate(app.habit, nowTs) : null;
    if (habit) list.push(habit);
    const food = modOn('eten') ? foodCandidate(app.food[k], nowTs) : null;
    if (food) list.push({ ...food, title: t('food.sug', { meal: t(`food.${food.id.slice(5)}`).toLowerCase() }) });
    const chore = modOn('huishouden') ? choreCandidate(choreList(), nowTs) : null;
    if (chore) list.push(chore);
    const bill = modOn('geld') ? billCandidate(app.bills, nowTs) : null;
    if (bill) list.push(bill);
    for (const c of modOn('mensen') ? peopleCandidates(app.people, nowTs) : []) {
      const key = c.id.startsWith('jarig:') ? 'people.jarig' : c.id.startsWith('bijna') ? 'people.soon' : 'people.contact';
      list.push({ ...c, title: t(key, { name: c.title! }) });
    }
    if (modOn('slaap') && shortOnSleep(app.sleep, nowTs)) {
      list.push({ id: 'slaap-tip', dir: 'zelfzorg', minutes: 5, when: ['avond'], title: t('sleep.tip.title'), boost: 0.5 });
    }
    return list;
  }

  /** Hoeveel minuten er zijn tot de wachtkamer-afspraak of de volgende afspraak in je agenda (5 min marge). */
  function limitNow(ts: number): number | undefined {
    const w = waitMinutes(app.wait, ts);
    const next = minutesToNext(app.calEvents, ts);
    const c = next ? Math.max(1, next.minutes - 5) : null;
    const tr = modOn('vertrek') ? nextTrip(app.trips, ts) : null;
    const l = tr ? Math.max(1, tr.minutes) : null;
    const all = [w, c, l].filter((x): x is number => x !== null);
    return all.length ? Math.min(...all) : undefined;
  }

  function refresh() {
    const day = untrack(() => ({
      energy: app.energy[dayKey(Date.now())],
      rough: !!app.rough[dayKey(Date.now())] || overloaded(app.senses, Date.now()) || workAnyway,
      limit: limitNow(Date.now())
    }));
    current = pick(app.engine, Date.now(), { skip, dir: chosen ?? undefined, ...day }, untrack(extras));
    active = current?.suggestion.dir ?? null;
  }

  // Nieuwe keuze op het kompas: opnieuw kiezen in die richting.
  $effect(() => {
    void chosen;
    void app.energy[key];
    void app.rough[key];
    void app.senses;
    void app.wait;
    void app.calEvents;
    void app.trips;
    void app.settings.hidden;
    void workAnyway;
    untrack(() => {
      skip = [];
      mode = 'suggest';
      refresh();
    });
  });

  function other() {
    if (current) skip = [...skip, current.suggestion.id];
    note = '';
    refresh();
  }

  function later() {
    if (!current) return;
    app.engine = postpone(app.engine, current.suggestion, Date.now());
    save();
    note = t('now.later.toast');
    refresh();
  }

  function start() {
    note = '';
    // Medicatie: met één tik afvinken.
    const med = current?.suggestion;
    if (med?.medTime) {
      const medId = med.id.slice(4).split('@')[0];
      takeDose(medId, med.medTime);
      note = t('med.done');
      refresh();
      return;
    }
    // Een rekening betaal je zelf; Kompas opent je lijstje.
    if (current?.suggestion.id.startsWith('rekening:')) {
      location.hash = '#geld';
      return;
    }
    // Een stapje van een taak doe je op het taakscherm, met timer.
    if (current?.suggestion.taskId) {
      location.hash = `#taak-${current.suggestion.taskId}`;
      return;
    }
    mode = 'busy';
  }

  function ready() {
    if (!current) return;
    const id = current.suggestion.id;
    app.engine = markDone(app.engine, current.suggestion, Date.now());
    save();
    if (id === 'gewoonte') tickHabit();
    if (id.startsWith('samen:')) markTogether(id.slice(6));
    if (id.startsWith('klus:')) markChore(id.slice(5));
    if (id.startsWith('contact:') || id.startsWith('jarig:')) markContacted(id.slice(id.indexOf(':') + 1));
    if (id.startsWith('eten:')) toggleMeal(id.slice(5) as Meal);
    mode = 'done';
  }

  function again() {
    chosen = null;
    skip = [];
    mode = 'suggest';
    refresh();
  }

  let lv = $derived(levels(app.engine, now));
  let endTime = $derived.by(() => {
    const m = app.profile.work?.to ?? 0;
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  });
  const title = (c: Pick['suggestion']) => c.title ?? t(`sug.${c.id}.title`);
  let why = $derived.by(() => {
    if (!current) return '';
    const r = current.reason;
    const dir = dirName(r.dir);
    const c = current.suggestion;
    if (c.medTime) return t('med.now.why');
    if (c.id === 'slaap-tip') return t('sleep.tip.why');
    if (c.id.startsWith('oppepper:')) return t('boost.why');
    if (c.id.startsWith('samen:')) return t('together.why');
    if (c.id.startsWith('plek:')) return t('places.why');
    if (c.id === 'gewoonte') return t('habit.why');
    if (c.id.startsWith('eten:')) return t('food.why', { meal: t(`food.${c.id.slice(5)}`).toLowerCase() });
    if (c.id.startsWith('klus:')) return t('house.why');
    if (c.id.startsWith('jarig:')) return t('people.jarig.why');
    if (c.id.startsWith('bijna-jarig:')) return t('people.soon.why');
    if (c.id.startsWith('contact:')) return t('people.contact.why');
    if (c.id.startsWith('rekening:')) return t('money.why');
    const taskWhy = c.taskId ? app.tasks.find((x) => x.id === c.taskId)?.why : undefined;
    const own = c.taskId ? (taskWhy ? t('why.show', { why: taskWhy }) : '') : t(`sug.${c.id}.why`);
    const rule = r.kind === 'full' ? t('why.full', { dir }) : t(`why.${r.kind}`, { dir, n: r.level });
    return `${rule} ${own}`.trim();
  });
</script>

<section class="card" aria-label={t('now.title')} aria-live="polite">
  {#if isPaused}
    <div class="calm">
      <p><b>{t('pause.card')}</b></p>
      <button class="pill" onclick={() => setPause(null)}>{t('pause.resume')}</button>
    </div>
  {:else}
  {#if waitLeft !== null && app.wait}
    <div class="calm">
      <p>{t('wait.banner', { what: app.wait.label ?? t('wait.banner.what'), time: new Date(app.wait.until).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' }), n: waitLeft })}</p>
      <button class="pill" onclick={stopWait}>{t('wait.stop')}</button>
    </div>
  {/if}
  {#if trip}
    <div class="calm leave" role="status">
      <p><b>{trip.minutes > 0 ? t('trip.card.in', { n: trip.minutes }) : t('trip.card.now')}</b> {t('trip.card.text', { title: trip.trip.title, time: hm(trip.trip.arrive) })}</p>
      <div class="row">
        <a class="pill" href={wazeLink(trip.trip.to)} target="_blank" rel="noopener">{t('trip.waze')}</a>
        <a class="pill" href="#vertrek">{t('trip.checklist')}</a>
      </div>
    </div>
  {/if}
  {#if full && !workAnyway}
    <div class="calm">
      <p><b>{t('senses.full.title')}.</b> {t('senses.full.text')}</p>
      <button class="pill" onclick={() => setSenses(3)}>{t('senses.full.off')}</button>
    </div>
  {:else if rough && !workAnyway}
    <div class="calm">
      <p><b>{t('rough.title')}.</b> {t('rough.text')}</p>
      <button class="pill" onclick={() => setRough(key, false)}>{t('rough.off')}</button>
    </div>
  {/if}
  {#if calBusy}
    <p class="head" style="color: var(--muted)">{t('cal.now')}</p>
    <p class="title">{t('cal.now.text', { title: calBusy.title || t('cal.busy'), end: new Date(calBusy.end).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' }) })}</p>
    <div class="row"><button class="pill" onclick={() => (workAnyway = true)}>{t('work.anyway')}</button></div>
  {:else if working}
    <p class="head" style="color: var(--muted)">{t('work.busy')}</p>
    <p class="title">{t('work.text', { end: endTime })}</p>
    <div class="row"><button class="pill" onclick={() => (workAnyway = true)}>{t('work.anyway')}</button></div>
  {:else if !current}
    <p class="title">{t('now.empty')}</p>
  {:else}
    {@const s = current.suggestion}
    {#if mode === 'suggest'}
      <p class="head" style="color: var(--{s.dir}-ink)">
        {t('now.title')} · {s.medTime ? t('med.now', { time: s.medTime }) : s.taskTitle ? t('now.task', { title: s.taskTitle }) : dirName(s.dir)}{#if !s.medTime}{' · '}{t('now.min', { n: s.minutes })}{/if}
      </p>
      <p class="title">{title(s)}</p>
      <p class="why">{why}</p>
      <button class="big" style="background: var(--{s.dir}); color: var(--on-accent)" onclick={start}>
        {s.medTime ? t('med.take') : t('now.start')}
      </button>
      <div class="row">
        <button class="pill" onclick={other}>{t('now.other')}</button>
        <button class="pill" onclick={later}>{t('now.later')}</button>
      </div>
      {#if note}<p class="note">{note}</p>{/if}
    {:else if mode === 'busy'}
      <p class="head" style="color: var(--{s.dir}-ink)">{t('now.busy')} · {t('now.min', { n: s.minutes })}</p>
      <p class="title">{title(s)}</p>
      <p class="why">{t('now.busyText')}</p>
      <button class="big" style="background: var(--{s.dir}); color: var(--on-accent)" onclick={ready}>
        {t('now.ready')}
      </button>
      <div class="row">
        <button class="pill" onclick={() => (mode = 'suggest')}>{t('now.cancel')}</button>
      </div>
    {:else}
      <p class="head" style="color: var(--{s.dir}-ink)">{t('now.doneHead', { dir: dirName(s.dir) })}</p>
      <p class="title">{t('now.done')}</p>
      <p class="why">
        {lv[s.dir] >= STEPS
          ? t('now.doneFull', { dir: dirName(s.dir) })
          : t('now.doneText', { dir: dirName(s.dir), n: lv[s.dir] })}
      </p>
      <button class="big neutral" onclick={again}>{t('now.again')}</button>
    {/if}
  {/if}
  {/if}
</section>

<style>
  .card {
    background: var(--card);
    box-shadow: var(--card-shadow);
    border-radius: 28px;
    padding: 20px 22px;
  }
  .head {
    margin: 0;
    font-size: 14px;
    font-weight: 800;
  }
  .title {
    margin: 10px 0 0;
    font-size: 24px;
    line-height: 1.2;
    font-weight: 800;
  }
  .why {
    margin: 6px 0 16px;
    font-size: 15px;
    color: var(--muted);
  }
  .row {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }
  .row .pill {
    flex: 1;
  }
  .neutral {
    background: var(--chip);
  }
  .calm {
    display: flex;
    gap: 10px;
    align-items: center;
    margin: -6px -8px 14px;
    padding: 10px 10px 10px 14px;
    border-radius: 18px;
    background: var(--chip);
  }
  .calm.leave {
    flex-direction: column;
    align-items: stretch;
    background: color-mix(in srgb, var(--werk) 18%, var(--chip));
  }
  .calm.leave .row {
    margin-top: 0;
  }
  .calm.leave .pill {
    flex: 1;
    display: grid;
    place-items: center;
    text-decoration: none;
    color: var(--ink);
  }
  .calm p {
    flex: 1;
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .calm b {
    color: var(--ink);
  }
  .calm .pill {
    background: var(--card);
    flex: none;
  }
  .note {
    margin: 10px 0 0;
    font-size: 14px;
    color: var(--muted);
    text-align: center;
  }
</style>
