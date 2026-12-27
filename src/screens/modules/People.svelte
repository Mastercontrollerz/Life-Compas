<script lang="ts">
  // Mensen: verjaardagen en een seintje als je iemand lang niet sprak.
  import BackLink from '../../components/BackLink.svelte';
  import { contactDue, daysToBirthday, type Person } from '../../lib/modules/more';
  import { locale } from '../../lib/i18n';
  import { app, contacted, removePerson, savePerson, t } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let name = $state('');
  let birthday = $state('');
  let every = $state(14);
  let editId = $state<string | undefined>();

  const order = (p: Person) => Math.min(daysToBirthday(p, now) ?? 999, -(contactDue(p, now) ?? -999));
  let list = $derived([...app.people].sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name)));
  const bday = (p: Person) => {
    const d = daysToBirthday(p, now);
    if (d === null) return '';
    if (d === 0) return t('people.bday.today');
    if (d === 1) return t('people.bday.tomorrow');
    const [m, dd] = p.birthday!.split('-').map(Number);
    const date = new Date(2000, m - 1, dd).toLocaleDateString(locale(app.settings.lang), { day: 'numeric', month: 'long' });
    return d <= 31 ? t('people.bday.in', { n: d, date }) : t('people.bday.on', { date });
  };
  const contact = (p: Person) => {
    const c = contactDue(p, now);
    if (c === null) return '';
    return c >= 0 ? t('people.contact.due') : t('people.contact.in', { n: -c });
  };

  function submit(e: SubmitEvent) {
    e.preventDefault();
    // Datumveld geeft JJJJ-MM-DD; we bewaren alleen maand en dag.
    const md = birthday ? birthday.slice(5) : undefined;
    savePerson({ id: editId, name, birthday: md, every: Number(every) || 0 });
    name = '';
    birthday = '';
    every = 14;
    editId = undefined;
  }
  function edit(p: Person) {
    editId = p.id;
    name = p.name;
    birthday = p.birthday ? `2000-${p.birthday}` : '';
    every = p.every ?? 0;
    document.getElementById('pp-name')?.focus();
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('people.title')}</h1>
  <p class="intro">{t('people.intro')}</p>

  <section class="card">
    {#if list.length === 0}
      <p class="muted" style="margin: 0">{t('people.empty')}</p>
    {:else}
      <ul class="list">
        {#each list as p (p.id)}
          {@const d = daysToBirthday(p, now)}
          <li class="item">
            <span class="tx">
              {#if d === 0}🎂 {/if}<b>{p.name}</b>
              <small>{[bday(p), contact(p)].filter(Boolean).join(' · ')}</small>
            </span>
            <span class="acts">
              <button class="pill" onclick={() => contacted(p.id)}>{t('people.spoke')}</button>
              <button class="pill" onclick={() => edit(p)}>{t('spots.edit')}</button>
              <button class="pill" aria-label="{t('thought.remove')}: {p.name}" onclick={() => removePerson(p.id)}>✕</button>
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <form class="card" onsubmit={submit}>
    <label class="field" for="pp-name">{t('people.name')}</label>
    <input id="pp-name" class="in" bind:value={name} required />
    <div class="two">
      <label class="field">{t('people.bday')}<input type="date" bind:value={birthday} /></label>
      <label class="field">{t('people.every')}<input type="number" min="0" max="365" bind:value={every} /></label>
    </div>
    <p class="muted">{t('people.every.hint')}</p>
    <button class="big save" type="submit">{editId ? t('spots.update') : t('people.add')}</button>
  </form>
</div>

<style>
  .item {
    flex-wrap: wrap;
  }
  .item .tx {
    flex: 1 1 100%;
  }
  .acts {
    display: flex;
    gap: 6px;
    margin-left: auto;
  }
</style>
