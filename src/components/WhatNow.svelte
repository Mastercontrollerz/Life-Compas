<script lang="ts">
  import { untrack } from 'svelte';
  import { STEPS, type DirectionId } from '../lib/directions';
  import { levels, markDone, pick, postpone, type Pick } from '../lib/engine';
  import { app, save, t, dirName } from '../lib/store.svelte';
  import { taskCandidates } from '../lib/tasks';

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

  function refresh() {
    current = pick(app.engine, Date.now(), { skip, dir: chosen ?? undefined }, taskCandidates(app.tasks));
    active = current?.suggestion.dir ?? null;
  }

  // Nieuwe keuze op het kompas: opnieuw kiezen in die richting.
  $effect(() => {
    void chosen;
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
    // Een stapje van een taak doe je op het taakscherm, met timer.
    if (current?.suggestion.taskId) {
      location.hash = `#taak-${current.suggestion.taskId}`;
      return;
    }
    mode = 'busy';
  }

  function ready() {
    if (!current) return;
    app.engine = markDone(app.engine, current.suggestion, Date.now());
    save();
    mode = 'done';
  }

  function again() {
    chosen = null;
    skip = [];
    mode = 'suggest';
    refresh();
  }

  let lv = $derived(levels(app.engine, now));
  const title = (c: Pick['suggestion']) => c.title ?? t(`sug.${c.id}.title`);
  let why = $derived.by(() => {
    if (!current) return '';
    const r = current.reason;
    const dir = dirName(r.dir);
    const own = current.suggestion.taskId ? '' : t(`sug.${current.suggestion.id}.why`);
    const rule = r.kind === 'full' ? t('why.full', { dir }) : t(`why.${r.kind}`, { dir, n: r.level });
    return `${rule} ${own}`.trim();
  });
</script>

<section class="card" aria-label={t('now.title')} aria-live="polite">
  {#if !current}
    <p class="title">{t('now.empty')}</p>
  {:else}
    {@const s = current.suggestion}
    {#if mode === 'suggest'}
      <p class="head" style="color: var(--{s.dir}-ink)">
        {t('now.title')} · {s.taskTitle ? t('now.task', { title: s.taskTitle }) : dirName(s.dir)} · {t('now.min', { n: s.minutes })}
      </p>
      <p class="title">{title(s)}</p>
      <p class="why">{why}</p>
      <button class="big" style="background: var(--{s.dir}); color: var(--on-accent)" onclick={start}>
        {t('now.start')}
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
  .note {
    margin: 10px 0 0;
    font-size: 14px;
    color: var(--muted);
    text-align: center;
  }
</style>
