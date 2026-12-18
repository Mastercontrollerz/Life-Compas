<script lang="ts">
  import Sheet from './Sheet.svelte';
  import type { Energy } from '../lib/engine';
  import { app, setEnergy, setRough, setSenses, t, today } from '../lib/store.svelte';
  import { SENSES_MS } from '../lib/modules/small';

  let open = $state(false);
  const levels: Energy[] = ['laag', 'midden', 'hoog'];
  let key = $derived(today());
  let energy = $derived(app.energy[key] ?? 'midden');
  let rough = $derived(!!app.rough[key]);
  // Aantal streepjes in het batterij-icoon.
  let senses = $derived(app.senses && Date.now() - app.senses.at < SENSES_MS ? app.senses.level : 0);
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
  <h3 id="senses-h">{t('senses.title')}</h3>
  <div class="seg five" role="radiogroup" aria-labelledby="senses-h">
    {#each [1, 2, 3, 4, 5] as l (l)}
      <button role="radio" aria-checked={senses === l} onclick={() => setSenses(l)}>{t(`senses.${l}`)}</button>
    {/each}
  </div>
  <p class="hint">{senses === 5 ? t('senses.full.hint') : t('senses.hint')}</p>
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
  h3 {
    margin: 22px 0 0;
    font-size: 15px;
    font-weight: 800;
  }
  .five button {
    font-size: 13px;
    padding: 0 2px;
  }
  .hint {
    margin: 8px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
</style>
