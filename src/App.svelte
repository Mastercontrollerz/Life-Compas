<script lang="ts">
  import NavBar from './components/NavBar.svelte';
  import Modules from './components/Modules.svelte';
  import Today from './screens/Today.svelte';
  import Me from './screens/Me.svelte';
  import Week from './screens/Week.svelte';
  import TaskView from './screens/TaskView.svelte';
  import CheckIn from './screens/CheckIn.svelte';
  import Onboarding from './screens/Onboarding.svelte';
  import type { Tab } from './lib/nav';
  import { app } from './lib/store.svelte';

  const fromHash = (): Tab => {
    const h = location.hash.slice(1);
    return h === 'week' || h === 'jij' ? h : 'vandaag';
  };
  const taskFromHash = () => (location.hash.startsWith('#taak-') ? location.hash.slice(6) : null);

  let tab = $state<Tab>(fromHash());
  let taskId = $state<string | null>(taskFromHash());
  let checkin = $state(location.hash === '#checkin');
  let modules = $state(false);
  // Klok die elke minuut tikt, voor begroeting en weekstand.
  let now = $state(Date.now());

  $effect(() => {
    const onHash = () => {
      tab = fromHash();
      taskId = taskFromHash();
      checkin = location.hash === '#checkin';
      scrollTo(0, 0);
    };
    addEventListener('hashchange', onHash);
    const id = setInterval(() => (now = Date.now()), 60_000);
    return () => {
      removeEventListener('hashchange', onHash);
      clearInterval(id);
    };
  });

  function applyLook() {
    const pref = app.settings.theme;
    const dark = pref === 'donker' || (pref === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.look = dark ? 'donker' : 'licht';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#15171C' : '#F6F4EF');
  }

  $effect(() => {
    void app.settings.theme;
    applyLook();
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyLook);
    return () => mq.removeEventListener('change', applyLook);
  });

  $effect(() => {
    document.documentElement.lang = app.settings.lang;
  });
</script>

<main>
  {#if checkin}
    <CheckIn {now} />
  {:else if taskId}
    {#key taskId}<TaskView id={taskId} />{/key}
  {:else if tab === 'vandaag'}
    <Today {now} />
  {:else if tab === 'week'}
    <Week {now} />
  {:else}
    <Me onlook={applyLook} />
  {/if}
</main>

{#if !app.profile.onboarded}
  <Onboarding onlook={applyLook} />
{/if}

<NavBar {tab} onmodules={() => (modules = true)} />
<Modules bind:open={modules} />

<style>
  main {
    max-width: 480px;
    margin: 0 auto;
    padding: calc(22px + env(safe-area-inset-top)) 20px calc(100px + env(safe-area-inset-bottom));
  }
</style>
