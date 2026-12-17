<script lang="ts">
  import Sheet from './Sheet.svelte';
  import type { Energy } from '../lib/engine';
  import { app, setEnergy, setRough, t, today } from '../lib/store.svelte';

  let open = $state(false);
  const levels: Energy[] = ['laag', 'midden', 'hoog'];
  let key = $derived(today());
  let energy = $derived(app.energy[key] ?? 'midden');
  let rough = $derived(!!app.rough[key]);
  // Aantal streepjes in het batterij-icoon.
  let bars = $derived(rough ? 0 : energy === 'laag' ? 1 : energy === 'midden' ? 2 : 3);
</script>

<button class="pill-btn" aria-label="{t('energy.title')}: {rough ? t('rough.on') : t(`energy.${energy}`)}" onclick={() => (open = true)}>
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="2.5" y="7" width="17" height="10" rx="2.5" /><path d="M22 11v2" />
    {#each Array(bars) as _, i (i)}<path d="M{6 + i * 4.5} 10.5v3" stroke-width="2.6" />{/each}
  </svg>
</button>

<Sheet bind:open title={t('energy.title')}>
  <div class="seg" role="radiogroup" aria-label={t('energy.title')}>
    {#each levels as l (l)}
      <button role="radio" aria-checked={!rough && energy === l} onclick={() => { setRough(key, false); setEnergy(key, l); }}>{t(`energy.${l}`)}</button>
    {/each}
  </div>
  {#if energy === 'laag' && !rough}<p class="hint">{t('energy.hint.laag')}</p>{/if}
  <button class="rough" aria-pressed={rough} onclick={() => setRough(key, !rough)}>{t('rough.on')}</button>
  <p class="hint">{t('rough.text')}</p>
</Sheet>

<style>
  .pill-btn {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: 0;
    background: var(--chip);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .seg {
    display: flex;
    gap: 6px;
    margin-top: 8px;
  }
  .seg button,
  .rough {
    flex: 1;
    height: 48px;
    border: 0;
    border-radius: 24px;
    background: var(--chip);
    font-weight: 600;
    font-size: 15px;
  }
  .seg [aria-checked='true'],
  .rough[aria-pressed='true'] {
    background: var(--ink);
    color: var(--bg);
    font-weight: 800;
  }
  .rough {
    width: 100%;
    margin-top: 18px;
  }
  .hint {
    margin: 8px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
</style>
