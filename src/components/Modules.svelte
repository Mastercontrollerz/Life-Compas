<script lang="ts">
  import Sheet from './Sheet.svelte';
  import { app, modOn, setModule, t } from '../lib/store.svelte';

  let { open = $bindable(false) }: { open: boolean } = $props();
  let editing = $state(false);
  $effect(() => {
    if (!open) editing = false;
  });

  // Groepen uit het ontwerp. De modules zelf komen in latere stappen.
  const groups = [
    { id: 'dag', items: ['agenda', 'ochtend', 'routines', 'wachtkamer', 'gewoonte', 'plekjes'] },
    { id: 'samen', items: ['partner', 'mensen', 'samen', 'relatie', 'focus', 'seintje'] },
    { id: 'lichaam', items: ['slaap', 'eten', 'medicatie', 'bewegen'] },
    { id: 'thuis', items: ['vertrek', 'huishouden', 'geld', 'waar-ligt-het'] },
    { id: 'hoofd', items: ['taken', 'wachtrij', 'overwinningen', 'oppeppers', 'dagboek', 'terugblik', 'hyperfocus', 'pauze'] }
  ];
  // Modules die al werken, met hun scherm.
  const ready: Record<string, string> = { taken: '#taken', slaap: '#slaap', medicatie: '#medicatie', dagboek: '#dagboek', wachtrij: '#wachtrij', overwinningen: '#overwinningen', oppeppers: '#oppeppers', vertrek: '#vertrek', focus: '#focus', terugblik: '#terugblik', ochtend: '#ochtend', wachtkamer: '#wachtkamer', samen: '#samen', plekjes: '#plekjes', gewoonte: '#gewoonte', seintje: '#seintje', eten: '#eten', bewegen: '#bewegen', huishouden: '#huishouden', geld: '#geld', 'waar-ligt-het': '#waar', hyperfocus: '#hyperfocus', pauze: '#pauze', mensen: '#mensen', routines: '#routines', relatie: '#relatie', agenda: '#agenda', partner: '#partner' };
</script>

<Sheet bind:open title={t('modules.title')}>
  <div class="bar">
    <p class="hint">{editing ? t('modules.edit.hint') : ''}</p>
    <button class="pill" aria-pressed={editing} onclick={() => (editing = !editing)}>{editing ? t('modules.edit.done') : t('modules.edit')}</button>
  </div>
  {#each groups as g (g.id)}
    {@const shown = editing ? g.items : g.items.filter((m) => modOn(m))}
    {#if shown.length}
    <h3>{t(`modules.${g.id}`)}</h3>
    <div class="tiles">
      {#each shown as m (m)}
        {#if editing}
          {@const on = modOn(m)}
          <button class="tile toggle" class:on aria-pressed={on} onclick={() => setModule(m, !on)}>
            <span>{t(`mod.${m}`)}</span>
            <small>{on ? t('modules.on') : t('modules.off')}</small>
          </button>
        {:else if ready[m]}
          <a class="tile on" href={ready[m]} onclick={() => (open = false)}>
            <span>{t(`mod.${m}`)}</span>
            <small>{t('mod.open')}</small>
          </a>
        {:else}
          <div class="tile" aria-disabled="true">
            <span>{t(`mod.${m}`)}</span>
            <small>{t('mod.soon')}</small>
          </div>
        {/if}
      {/each}
    </div>
    {/if}
  {/each}
  {#if !editing && app.settings.hidden?.length}
    <h3>{t('modules.hidden')}</h3>
    <div class="hidden-list">
      {#each groups.flatMap((g) => g.items).filter((m) => !modOn(m)) as m (m)}
        <a class="pill" href={ready[m]} onclick={() => (open = false)}>{t(`mod.${m}`)}</a>
      {/each}
    </div>
  {/if}
</Sheet>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 4px;
  }
  .bar .hint {
    flex: 1;
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }
  .bar .pill {
    flex: none;
  }
  .toggle {
    border: 1.5px dashed var(--muted);
    color: var(--muted);
    text-align: left;
    font: inherit;
    font-weight: 800;
    font-size: 14px;
  }
  .toggle.on {
    border: 1.5px solid var(--zelfzorg);
    background: var(--card);
    color: var(--ink);
  }
  .hidden-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .hidden-list .pill {
    display: inline-grid;
    place-items: center;
    padding: 0 16px;
    text-decoration: none;
    color: var(--muted);
  }
  h3 {
    margin: 16px 0 8px;
    font-size: 14px;
    color: var(--muted);
    font-weight: 800;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    gap: 8px;
  }
  .tile {
    min-height: 72px;
    border-radius: 18px;
    background: var(--chip);
    padding: 12px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    font-weight: 800;
    font-size: 14px;
    overflow-wrap: anywhere;
    hyphens: manual;
  }
  .tile.on {
    color: var(--ink);
    text-decoration: none;
    background: var(--card);
    border: 1.5px solid var(--zelfzorg);
  }
  small {
    font-weight: 600;
    font-size: 12px;
    color: var(--muted);
  }
</style>
