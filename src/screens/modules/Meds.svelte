<script lang="ts">
  import BackLink from '../../components/BackLink.svelte';
  import { dosesToday } from '../../lib/modules/meds';
  import { addMed, app, removeMed, t, takeDose, today } from '../../lib/store.svelte';

  let key = $derived(today());
  let doses = $derived(dosesToday(app.meds, app.medLog, key));
  let name = $state('');
  let times = $state<string[]>(['08:00']);
  let note = $state('');

  function submit(e: SubmitEvent) {
    e.preventDefault();
    addMed(name, times.filter(Boolean), note);
    name = '';
    note = '';
    times = ['08:00'];
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('med.title')}</h1>
  <p class="intro">{t('med.intro')}</p>

  <section class="card">
    <h2>{t('med.today')}</h2>
    {#if doses.length === 0}
      <p class="muted">{t('med.none')}</p>
    {:else}
      <ul class="doses">
        {#each doses as d (d.med.id + d.time)}
          <li>
            <button class="check" role="checkbox" aria-checked={d.taken} aria-label={t('med.mark', { name: d.med.name, time: d.time })} onclick={() => takeDose(d.med.id, d.time, key)}>
              {#if d.taken}✓{/if}
            </button>
            <span class="time">{d.time}</span>
            <span class="name" class:taken={d.taken}>{d.med.name}{#if d.med.note}<small>{d.med.note}</small>{/if}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="card">
    <h2>{t('med.list')}</h2>
    {#each app.meds as m (m.id)}
      <div class="med">
        <span><b>{m.name}</b> <small>{m.times.join(' · ')}</small></span>
        <button class="pill" aria-label={t('med.remove.label', { name: m.name })} onclick={() => removeMed(m.id)}>{t('med.remove')}</button>
      </div>
    {/each}
    <form onsubmit={submit}>
      <label class="field">{t('med.name')}<input bind:value={name} required autocomplete="off" /></label>
      <p class="field" style="margin-top: 10px">{t('med.times')}</p>
      <div class="times">
        {#each times as _, i (i)}
          <input class="in" type="time" aria-label="{t('med.times')} {i + 1}" bind:value={times[i]} />
        {/each}
        {#if times.length < 4}
          <button type="button" class="pill" onclick={() => (times = [...times, '20:00'])}>{t('med.time.add')}</button>
        {/if}
      </div>
      <label class="field" style="margin-top: 10px">{t('med.note')}<input bind:value={note} autocomplete="off" /></label>
      <button class="big save" type="submit">{t('med.add')}</button>
    </form>
  </section>
</div>

<style>
  .doses {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
  }
  .doses li {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    border-top: 1px solid var(--line);
  }
  .doses li:first-child {
    border-top: 0;
  }
  .check {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 2px solid var(--zelfzorg);
    background: none;
    font-weight: 800;
    font-size: 18px;
    color: var(--on-accent);
    flex: none;
  }
  .check[aria-checked='true'] {
    background: var(--zelfzorg);
  }
  .time {
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  .name {
    flex: 1;
  }
  .name.taken {
    color: var(--muted);
    text-decoration: line-through;
  }
  small {
    display: block;
    font-size: 13px;
    color: var(--muted);
    text-decoration: none;
  }
  .med {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px solid var(--line);
  }
  .med small {
    display: inline;
  }
  form {
    margin-top: 12px;
  }
  .times {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 4px;
  }
  .times .in {
    width: 120px;
    margin: 0;
  }
  .times .pill {
    height: 48px;
  }
</style>
