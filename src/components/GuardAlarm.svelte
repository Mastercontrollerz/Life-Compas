<script lang="ts">
  // Verschijnt overal in de app als de hyperfocus-wacht afloopt.
  import { app, startGuard, stopGuard, t } from '../lib/store.svelte';

  let { now }: { now: number } = $props();
  let due = $derived(!!app.guard && app.guard.until <= now);
  let told = false;
  const checks = ['hyper.c.stand', 'hyper.c.water', 'hyper.c.eat', 'hyper.c.loo', 'hyper.c.time'];
  let done = $state<string[]>([]);

  $effect(() => {
    if (!due || told) return;
    told = true;
    navigator.vibrate?.([300, 150, 300, 150, 300]);
    try {
      if ('Notification' in window && Notification.permission === 'granted') new Notification(t('hyper.alarm'), { body: t('hyper.alarm.text') });
    } catch {
      // Meldingen niet mogelijk in deze browser.
    }
  });
  function close() {
    stopGuard();
    told = false;
    done = [];
  }
  function again() {
    startGuard(app.guard?.minutes ?? 45);
    told = false;
    done = [];
  }
</script>

{#if due}
  <div class="alarm" role="alertdialog" aria-modal="true" aria-labelledby="al-t">
    <div class="inner">
      <h2 id="al-t">{t('hyper.alarm')}</h2>
      <p>{t('hyper.alarm.text')}</p>
      <ul>
        {#each checks as c (c)}
          <li>
            <button aria-pressed={done.includes(c)} onclick={() => (done = done.includes(c) ? done.filter((x) => x !== c) : [...done, c])}>
              <span aria-hidden="true">{done.includes(c) ? '✓' : ''}</span>{t(c)}
            </button>
          </li>
        {/each}
      </ul>
      <button class="big ok" onclick={close}>{t('hyper.done')}</button>
      <button class="pill more" onclick={again}>{t('hyper.again', { n: app.guard?.minutes ?? 45 })}</button>
    </div>
  </div>
{/if}

<style>
  .alarm {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: color-mix(in srgb, var(--bg) 70%, transparent);
    backdrop-filter: blur(6px);
    display: grid;
    place-items: center;
    padding: 20px;
  }
  .inner {
    width: min(420px, 100%);
    background: var(--card);
    border-radius: 28px;
    padding: 24px;
    box-shadow: var(--card-shadow);
  }
  h2 {
    margin: 0;
    font-size: 24px;
    font-weight: 800;
  }
  p {
    margin: 6px 0 0;
    color: var(--muted);
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 14px 0 0;
    display: grid;
    gap: 6px;
  }
  li button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 48px;
    padding: 0 12px;
    border: 0;
    border-radius: 14px;
    background: var(--chip);
    color: var(--ink);
    font-size: 16px;
    font-weight: 700;
    text-align: left;
  }
  li span {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--zelfzorg);
    display: grid;
    place-items: center;
    font-size: 13px;
  }
  [aria-pressed='true'] span {
    background: var(--zelfzorg);
    color: var(--on-accent);
  }
  .ok {
    margin-top: 16px;
    background: var(--zelfzorg);
    color: var(--on-accent);
  }
  .more {
    display: block;
    margin: 10px auto 0;
  }
</style>
