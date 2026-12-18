<script lang="ts">
  // Geld: vaste rekeningen op tijd betalen. Alleen een herinnering; Kompas kijkt niet in je bank.
  import BackLink from '../../components/BackLink.svelte';
  import { daysUntil, monthKey } from '../../lib/modules/home';
  import { locale } from '../../lib/i18n';
  import { addBill, app, removeBill, t, togglePaid } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let m = $derived(monthKey(now));
  let list = $derived([...app.bills].sort((a, b) => Number(a.paid.includes(m)) - Number(b.paid.includes(m)) || daysUntil(a, now) - daysUntil(b, now)));
  let open = $derived(app.bills.filter((b) => !b.paid.includes(m)));
  let openSum = $derived(open.reduce((s, b) => s + (b.amount ?? 0), 0));
  let title = $state('');
  let day = $state(1);
  let amount = $state<number | undefined>();
  let editing = $state(false);
  const money = (n: number) => new Intl.NumberFormat(locale(app.settings.lang), { style: 'currency', currency: 'EUR' }).format(n);
  const when = (d: number) => (d < 0 ? t('money.late', { n: -d }) : d === 0 ? t('money.today') : d === 1 ? t('money.tomorrow') : t('money.in', { n: d }));

  function submit(e: SubmitEvent) {
    e.preventDefault();
    addBill(title, Number(day), amount ? Number(amount) : undefined);
    title = '';
    amount = undefined;
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('money.title')}</h1>
  <p class="intro">{t('money.intro')}</p>

  <section class="card">
    <h2>{open.length ? t('money.open', { n: open.length }) : t('money.allpaid')}</h2>
    {#if openSum > 0}<p class="muted">{t('money.sum', { sum: money(openSum) })}</p>{/if}
    <ul class="list">
      {#each list as b (b.id)}
        {@const paid = b.paid.includes(m)}
        <li class:paid>
          <span class="tx">{b.title}{#if b.amount}{' · '}{money(b.amount)}{/if}<small>{paid ? t('money.paid') : when(daysUntil(b, now))} · {t('money.day', { n: b.day })}</small></span>
          {#if editing}
            <button class="pill" aria-label="{t('thought.remove')}: {b.title}" onclick={() => removeBill(b.id)}>✕</button>
          {:else}
            <button class="pill" aria-pressed={paid} onclick={() => togglePaid(b.id)}>{paid ? t('money.undo') : t('money.pay')}</button>
          {/if}
        </li>
      {/each}
    </ul>
    <button class="pill edit" onclick={() => (editing = !editing)}>{editing ? t('house.ready') : t('house.edit')}</button>
  </section>

  {#if editing || !app.bills.length}
    <form class="card" onsubmit={submit}>
      <label class="field" for="m-title">{t('money.new')}</label>
      <input id="m-title" class="in" bind:value={title} placeholder={t('money.new.ph')} required />
      <div class="two">
        <label class="field">{t('money.dayof')}<input type="number" min="1" max="31" bind:value={day} required /></label>
        <label class="field">{t('money.amount')}<input type="number" min="0" step="0.01" bind:value={amount} /></label>
      </div>
      <button class="big save" type="submit">{t('money.add')}</button>
    </form>
  {/if}
  <p class="muted" style="margin: 12px 4px 0">{t('money.note')}</p>
</div>

<style>
  .paid .tx {
    color: var(--muted);
  }
  .edit {
    display: block;
    margin: 12px auto 0;
  }
</style>
