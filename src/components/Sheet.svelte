<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../lib/store.svelte';

  let { open = $bindable(false), title, children }: { open: boolean; title: string; children: Snippet } = $props();
  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  aria-label={title}
  onclose={() => (open = false)}
  onclick={(e) => e.target === dialog && (open = false)}
>
  <div class="inner">
    <div class="top">
      <h2>{title}</h2>
      <button class="pill" onclick={() => (open = false)}>{t('inbox.close')}</button>
    </div>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    position: fixed;
    inset: auto 0 0 0;
    width: 100%;
    max-width: 480px;
    max-height: 80vh;
    margin: 0 auto;
    padding: 0;
    border: 0;
    border-radius: 28px 28px 0 0;
    background: var(--card);
    color: var(--ink);
    animation: up 0.25s ease;
  }
  dialog::backdrop {
    background: rgba(0, 0, 0, 0.4);
  }
  .inner {
    padding: 20px 24px calc(24px + env(safe-area-inset-bottom));
  }
  .top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }
  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 800;
  }
  @keyframes up {
    from {
      transform: translateY(40px);
      opacity: 0;
    }
  }
</style>
