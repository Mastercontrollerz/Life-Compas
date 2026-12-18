<script lang="ts">
  import { DIRECTIONS, STEPS, type DirectionId } from '../lib/directions';
  import { addDays, balance, bestWeekday, dayStart, levels, weekDays, weekStart } from '../lib/engine';
  import { locale } from '../lib/i18n';
  import { app, dirName, t } from '../lib/store.svelte';

  let { now }: { now: number } = $props();

  type Part = 'dagen' | 'balans' | 'samen';
  const parts: Part[] = ['dagen', 'balans', 'samen'];
  let part = $state<Part>('dagen');
  let offset = $state(0); // 0 = deze week, -1 = vorige week

  let ws = $derived(addDays(weekStart(now), offset * 7));
  let lv = $derived(levels(app.engine, ws));
  let days = $derived(weekDays(app.engine, ws));
  /** Afspraken uit je agenda en goedgekeurde samen-momenten op die dag. */
  const calFor = (start: number) => {
    const end = addDays(start, 1);
    const cal = app.calEvents.filter((e) => e.start < end && e.end > start).map((e) => ({ ...e, samen: false }));
    const samen = (app.pairCache?.proposals ?? [])
      .filter((p) => p.status === 'ja' && p.start >= start && p.start < end)
      .map((p) => ({ start: p.start, end: p.end, title: p.what, allDay: false, samen: true }));
    return [...cal, ...samen].sort((a, b) => a.start - b.start);
  };
  let today = $derived(dayStart(now));

  const fmt = (ts: number, o: Intl.DateTimeFormatOptions) => new Date(ts).toLocaleDateString(locale(app.settings.lang), o);
  const time = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });

  let range = $derived(
    t('week.range', {
      from: fmt(ws, { day: 'numeric', ...(new Date(ws).getMonth() !== new Date(addDays(ws, 6)).getMonth() ? { month: 'long' } : {}) }),
      to: fmt(addDays(ws, 6), { day: 'numeric', month: 'long' })
    })
  );

  const join = (ids: DirectionId[]) => {
    const names = ids.map((id) => dirName(id).toLowerCase());
    return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${t('week.and')} ${names.at(-1)}`;
  };
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  let summary = $derived.by(() => {
    const b = balance(lv);
    const out: string[] = [];
    if (b.room.length) out.push(t('week.room', { list: join(b.room) }));
    if (b.good.length) out.push(t(b.good.length > 1 ? 'week.good.many' : 'week.good', { list: cap(join(b.good)) }));
    if (!b.room.length && !b.good.length) out.push(t('week.allgood'));
    return out.join(' ');
  });

  let notices = $derived(
    DIRECTIONS.map((d) => ({ dir: d.id, day: bestWeekday(app.engine, d.id) })).filter((x) => x.day !== null)
  );
  const dayName = (i: number) => fmt(addDays(weekStart(now), i), { weekday: 'long' });

  function keyNav(e: KeyboardEvent) {
    const i = parts.indexOf(part);
    if (e.key === 'ArrowRight') part = parts[(i + 1) % 3];
    if (e.key === 'ArrowLeft') part = parts[(i + 2) % 3];
  }
</script>

<header>
  <div>
    <h1>{t('week.title')}</h1>
    <p class="muted">{offset === 0 ? `${t('week.thisweek')} · ` : ''}{range}</p>
  </div>
  <div class="arrows">
    <button class="round" aria-label={t('week.prev')} disabled={offset <= -7} onclick={() => offset--}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
    </button>
    <button class="round" aria-label={t('week.next')} disabled={offset >= 4} onclick={() => offset++}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
    </button>
  </div>
</header>

<div class="tabs" role="tablist" aria-label={t('week.tabs')} tabindex="-1" onkeydown={keyNav}>
  {#each parts as p (p)}
    <button role="tab" aria-selected={part === p} tabindex={part === p ? 0 : -1} onclick={() => (part = p)}>{t(`week.${p}`)}</button>
  {/each}
</div>

{#if part === 'dagen'}
  <section class="days" aria-label={t('week.dagen')}>
    {#each days as d (d.start)}
      {@const past = d.start < today}
      {@const isToday = d.start === today}
      {@const cal = calFor(d.start)}
      <div class="day" class:past>
        <div class="date">
          <div class="wd">{fmt(d.start, { weekday: 'short' })}</div>
          <div class="num" class:today={isToday} aria-current={isToday ? 'date' : undefined}>{new Date(d.start).getDate()}</div>
        </div>
        <div class="items">
          {#each cal as e, i (`c${i}`)}
            <div class="item" style="--c: var(--muted)">
              <span class="dot" aria-hidden="true"></span>
              <span class="txt"><b>{e.allDay ? '' : time(e.start)}</b> {e.title || t('cal.busy')}</span>
              <span class="tag">{e.samen ? t('week.samen.tag') : t('week.cal.tag')}</span>
            </div>
          {/each}
          {#each d.items as it, i (i)}
            <div class="item" style="--c: var(--{it.dir})">
              <span class="dot" aria-hidden="true"></span>
              <span class="txt"><b>{time(it.at)}</b> {it.title ?? (it.sid ? t(`sug.${it.sid}.title`) : dirName(it.dir))}</span>
              <span class="tag">{t('week.done')}</span>
            </div>
          {/each}
          {#if !cal.length && !d.items.length}
            <div class="item empty">
              <span class="dot" aria-hidden="true"></span>
              <span class="txt">{past || isToday ? t('week.nothing') : t('week.free')}</span>
            </div>
          {/if}
        </div>
      </div>
    {/each}
    {#if !app.cals.length}<p class="muted small"><a href="#agenda">{t('week.agenda.link')}</a></p>{/if}
  </section>
{:else if part === 'balans'}
  <section class="card" aria-label={t('week.balans')}>
    <h2>{offset === 0 ? t('week.balance.title') : t('week.balance.other')}</h2>
    <div class="bars">
      {#each DIRECTIONS as d (d.id)}
        <div class="bar" style="--c: var(--{d.id})">
          <span class="name" style="color: var(--{d.id}-ink)">{dirName(d.id)}</span>
          <span class="steps" aria-hidden="true">
            {#each Array(STEPS) as _, j (j)}<span class:on={j < lv[d.id]}></span>{/each}
          </span>
          <span class="muted small">{t('compass.of', { n: lv[d.id] })}</span>
        </div>
      {/each}
    </div>
    <p class="muted">{summary}</p>
  </section>
  <section class="card">
    <h2>{t('week.notice')}</h2>
    {#if notices.length}
      {#each notices as n (n.dir)}
        <p class="muted">{t('week.notice.best', { day: dayName(n.day!), dir: dirName(n.dir).toLowerCase() })}</p>
      {/each}
    {:else}
      <p class="muted">{t('week.notice.none')}</p>
    {/if}
  </section>
{:else}
  <section class="card" aria-label={t('week.samen')}>
    <p class="kicker">{t('week.samen.goal')}</p>
    <div class="goal" aria-hidden="true">
      {#each Array(STEPS) as _, j (j)}<span class:on={j < lv.geliefde}></span>{/each}
    </div>
    <p class="muted">{t('week.samen.count', { n: days.reduce((a, d) => a + d.items.filter((x) => x.dir === 'geliefde').length, 0) })}</p>
  </section>
  <section class="card">
    <p class="muted">{t('week.samen.soon')}</p>
  </section>
{/if}

<style>
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  h1 {
    margin: 0;
    font-size: 26px;
    font-weight: 800;
  }
  .muted {
    color: var(--muted);
    margin: 2px 0 0;
    font-size: 14px;
    line-height: 1.45;
  }
  .small {
    font-size: 13px;
  }
  .arrows {
    display: flex;
    gap: 8px;
  }
  .round {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: var(--chip);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .round:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .tabs {
    margin-top: 18px;
    background: var(--chip);
    border-radius: 22px;
    padding: 4px;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
  }
  .tabs button {
    height: 40px;
    border: 0;
    border-radius: 18px;
    font-size: 14px;
    background: transparent;
    color: var(--muted);
    font-weight: 600;
  }
  .tabs [aria-selected='true'] {
    background: var(--card);
    color: var(--ink);
    font-weight: 800;
  }
  .days {
    margin-top: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .day {
    display: grid;
    grid-template-columns: 44px 1fr;
    gap: 12px;
  }
  .day.past {
    opacity: 0.6;
  }
  .date {
    text-align: center;
    padding-top: 4px;
  }
  .wd {
    font-size: 13px;
    color: var(--muted);
  }
  .num {
    margin: 2px auto 0;
    width: 36px;
    height: 36px;
    border-radius: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 17px;
    font-weight: 800;
  }
  .num.today {
    background: var(--ink);
    color: var(--bg);
  }
  .items {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .item {
    min-height: 40px;
    padding: 8px 12px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    background: var(--chip);
  }
  .item b {
    font-weight: 800;
  }
  .item .txt {
    flex: 1;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 5px;
    flex: none;
    background: var(--c);
  }
  .item.empty {
    background: none;
    border: 1.5px dashed var(--line);
    color: var(--muted);
  }
  .item.empty .dot {
    background: none;
    border: 1.5px dashed var(--muted);
  }
  .tag {
    font-size: 12px;
    color: var(--muted);
  }
  .card {
    margin-top: 14px;
    background: var(--card);
    box-shadow: var(--card-shadow);
    border-radius: 24px;
    padding: 18px 20px;
  }
  h2 {
    margin: 0 0 4px;
    font-size: 15px;
    font-weight: 800;
  }
  .bars {
    margin: 12px 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .bar {
    display: grid;
    grid-template-columns: minmax(0, 8.5em) 1fr auto;
    align-items: center;
    gap: 10px;
  }
  .bar .name {
    font-size: 14px;
    font-weight: 800;
  }
  .steps,
  .goal {
    display: flex;
    gap: 4px;
  }
  .steps span,
  .goal span {
    flex: 1;
    height: 10px;
    border-radius: 5px;
    border: 1.5px solid var(--c, var(--geliefde));
    opacity: 0.5;
  }
  .steps span.on,
  .goal span.on {
    background: var(--c, var(--geliefde));
    opacity: 1;
  }
  .goal {
    margin: 12px 0 10px;
  }
  .goal span {
    height: 12px;
    border-radius: 6px;
  }
  .kicker {
    margin: 0;
    font-size: 13px;
    font-weight: 800;
    color: var(--geliefde-ink);
  }
</style>
