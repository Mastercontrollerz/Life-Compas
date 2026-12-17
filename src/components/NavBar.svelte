<script lang="ts">
  import { t } from '../lib/store.svelte';
  import type { Tab } from '../lib/nav';

  let { tab, onmodules }: { tab: Tab; onmodules: () => void } = $props();

  const icons: Record<Tab, string> = {
    vandaag: '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4z"/>',
    week: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    modules:
      '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    jij: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const tabs: Tab[] = ['vandaag', 'week', 'modules', 'jij'];
</script>

<nav aria-label={t('nav.label')}>
  {#each tabs as id (id)}
    {#if id === 'modules'}
      <button onclick={onmodules}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">{@html icons[id]}</svg>
        {t(`nav.${id}`)}
      </button>
    {:else}
      <a href="#{id}" aria-current={tab === id ? 'page' : undefined}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">{@html icons[id]}</svg>
        {t(`nav.${id}`)}
      </a>
    {/if}
  {/each}
</nav>

<style>
  nav {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    max-width: 480px;
    margin: 0 auto;
    height: calc(76px + env(safe-area-inset-bottom));
    padding-bottom: calc(10px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line);
    background: var(--bg);
  }
  a,
  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    font-size: 13px;
    text-decoration: none;
    color: var(--muted);
    background: none;
    border: 0;
  }
  [aria-current='page'] {
    color: var(--ink);
    font-weight: 800;
  }
</style>
