<script lang="ts">
  import { t } from '../lib/store.svelte';

  let { open = $bindable(false) }: { open: boolean } = $props();
  let phase = $state<'in' | 'out'>('in');
  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return;
    phase = 'in';
    const id = setInterval(() => (phase = phase === 'in' ? 'out' : 'in'), 4000);
    return () => clearInterval(id);
  });
</script>

<dialog bind:this={dialog} aria-label={t('rest')} onclose={() => (open = false)}>
  <div class="wrap">
    <div class="ball {phase}" aria-hidden="true"></div>
    <p class="say" aria-live="polite">{t(phase === 'in' ? 'rest.in' : 'rest.out')}</p>
    <p class="hint">{t('rest.hint')}</p>
    <button class="big" onclick={() => (open = false)}>{t('rest.stop')}</button>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: var(--bg);
    color: var(--ink);
  }
  .wrap {
    height: 100%;
    max-width: 420px;
    margin: 0 auto;
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
  }
  .ball {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background: var(--vrienden);
    opacity: 0.85;
    transition: transform 4s ease-in-out;
    margin-bottom: 40px;
  }
  .ball.in {
    transform: scale(1.8);
  }
  .say {
    margin: 0;
    font-size: 28px;
    font-weight: 800;
  }
  .hint {
    margin: 0 0 24px;
    color: var(--muted);
    text-align: center;
  }
  .big {
    background: var(--chip);
    max-width: 320px;
  }
</style>
