<script lang="ts">
  // Lievelingsplekjes: waar kom jij tot rust? Op een zware dag stelt Kompas er één voor.
  import BackLink from '../../components/BackLink.svelte';
  import { addPlace, app, removePlace, t } from '../../lib/store.svelte';

  let name = $state('');
  let note = $state('');

  function submit(e: SubmitEvent) {
    e.preventDefault();
    addPlace(name, note);
    name = '';
    note = '';
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('places.title')}</h1>
  <p class="intro">{t('places.intro')}</p>

  <section class="card">
    {#if app.places.length === 0}
      <p class="muted" style="margin: 0">{t('places.empty')}</p>
    {:else}
      <ul class="list">
        {#each app.places as p (p.id)}
          <li>
            <span class="tx">{p.name}{#if p.note}<small>{p.note}</small>{/if}</span>
            <button class="pill" onclick={() => removePlace(p.id)}>{t('thought.remove')}</button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <form class="card" onsubmit={submit}>
    <label class="field" for="pl-name">{t('places.name')}</label>
    <input id="pl-name" class="in" bind:value={name} placeholder={t('places.name.ph')} required />
    <label class="field" for="pl-note" style="margin-top: 10px">{t('places.note')}</label>
    <input id="pl-note" class="in" bind:value={note} placeholder={t('places.note.ph')} />
    <button class="big save" type="submit">{t('places.save')}</button>
  </form>
</div>
