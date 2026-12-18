<script lang="ts">
  // Ochtendstart: rustig beginnen. Je dag in 3 regels en 1 eerste stapje.
  import BackLink from '../../components/BackLink.svelte';
  import { dayKey, markDone } from '../../lib/engine';
  import { dateLabel } from '../../lib/i18n';
  import { dosesToday } from '../../lib/modules/meds';
  import { currentStep, pickedToday } from '../../lib/tasks';
  import { app, save, seeMorning, t, tickHabit } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let key = $derived(dayKey(now));
  const hhmm = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

  let lines = $derived.by(() => {
    const out: string[] = [];
    const w = app.profile.work;
    const wd = (new Date(now).getDay() + 6) % 7;
    if (w && w.days.includes(wd) && w.to > w.from) out.push(t('morning.work', { from: hhmm(w.from), to: hhmm(w.to) }));
    else out.push(t('morning.free'));
    const doses = dosesToday(app.meds, app.medLog, key).filter((d) => !d.taken);
    if (doses.length) out.push(doses.length === 1 ? t('morning.med1', { time: doses[0].time }) : t('morning.meds', { n: doses.length, time: doses[0].time }));
    const picked = pickedToday(app.tasks, key);
    if (picked.length) out.push(t('morning.tasks', { list: picked.map((x) => x.title).join(', ') }));
    else out.push(t('morning.notasks'));
    if (out.length < 3 && app.habit) out.push(t('morning.habit', { title: app.habit.title }));
    return out.slice(0, 3);
  });

  // Het eerste stapje: je gewoonte, anders je eerste taak, anders een glas water.
  let first = $derived.by(() => {
    if (app.habit && !app.habit.days.includes(key)) return { kind: 'habit' as const, title: app.habit.title };
    const task = pickedToday(app.tasks, key)[0];
    const step = task ? currentStep(task) : null;
    if (task && step) return { kind: 'task' as const, title: step.title, id: task.id };
    return { kind: 'water' as const, title: t('sug.water.title') };
  });

  function doFirst() {
    const f = first;
    seeMorning();
    if (f.kind === 'task') {
      location.hash = `#taak-${f.id}`;
      return;
    }
    if (f.kind === 'habit') tickHabit(key);
    else {
      app.engine = markDone(app.engine, { id: 'water', dir: 'zelfzorg', minutes: 1 }, Date.now());
      save();
    }
    location.hash = '#vandaag';
  }
  function skip() {
    seeMorning();
    location.hash = '#vandaag';
  }
</script>

<div class="mod">
  <BackLink />
  <p class="date">{dateLabel(app.settings.lang, now)}</p>
  <h1>{t('morning.title')}</h1>
  <p class="intro">{t('morning.intro')}</p>

  <section class="card">
    <h2>{t('morning.day')}</h2>
    <ol class="three">
      {#each lines as l, i (i)}<li>{l}</li>{/each}
    </ol>
  </section>

  <section class="card">
    <h2>{t('morning.first')}</h2>
    <p class="first">{first.title}</p>
    <button class="big save" onclick={doFirst}>{first.kind === 'task' ? t('morning.go') : t('morning.did')}</button>
    <button class="pill skip" onclick={skip}>{t('morning.skip')}</button>
  </section>
</div>

<style>
  .date {
    margin: 0 0 2px;
    font-size: 14px;
    color: var(--muted);
  }
  .three {
    margin: 8px 0 0;
    padding-left: 22px;
    display: grid;
    gap: 8px;
    font-size: 16px;
    line-height: 1.4;
  }
  .first {
    margin: 6px 0 0;
    font-size: 22px;
    font-weight: 800;
  }
  .skip {
    display: block;
    margin: 10px auto 0;
  }
</style>
