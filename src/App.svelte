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
  import { app, tickRepeats } from './lib/store.svelte';
  import Tasks from './screens/Tasks.svelte';
  import Sleep from './screens/modules/Sleep.svelte';
  import Meds from './screens/modules/Meds.svelte';
  import Journal from './screens/modules/Journal.svelte';
  import Thoughts from './screens/modules/Thoughts.svelte';
  import Wins from './screens/modules/Wins.svelte';
  import Boosts from './screens/modules/Boosts.svelte';
  import Leave from './screens/modules/Leave.svelte';
  import Focus from './screens/modules/Focus.svelte';
  import Review from './screens/modules/Review.svelte';
  import Morning from './screens/modules/Morning.svelte';
  import Wait from './screens/modules/Wait.svelte';
  import Together from './screens/modules/Together.svelte';
  import Places from './screens/modules/Places.svelte';
  import HabitSeed from './screens/modules/HabitSeed.svelte';
  import Nudge from './screens/modules/Nudge.svelte';
  import Food from './screens/modules/Food.svelte';
  import Movement from './screens/modules/Movement.svelte';
  import House from './screens/modules/House.svelte';
  import Money from './screens/modules/Money.svelte';
  import Spots from './screens/modules/Spots.svelte';
  import Hyperfocus from './screens/modules/Hyperfocus.svelte';
  import Pause from './screens/modules/Pause.svelte';
  import { notifyNow } from './lib/notify-run';
  import GuardAlarm from './components/GuardAlarm.svelte';
  import People from './screens/modules/People.svelte';
  import Routines from './screens/modules/Routines.svelte';
  import Relation from './screens/modules/Relation.svelte';
  import Agenda from './screens/modules/Agenda.svelte';
  import Partner from './screens/modules/Partner.svelte';
  import { refreshCalendars, refreshPartner } from './lib/calendar.svelte';

  const fromHash = (): Tab => {
    const h = location.hash.slice(1);
    return h === 'week' || h === 'jij' ? h : 'vandaag';
  };
  const taskFromHash = () => (location.hash.startsWith('#taak-') ? location.hash.slice(6) : null);

  let tab = $state<Tab>(fromHash());
  let taskId = $state<string | null>(taskFromHash());
  let checkin = $state(location.hash === '#checkin');
  let tasksView = $state(location.hash === '#taken');
  let page = $state(location.hash.slice(1));
  let modules = $state(false);
  // Klok die elke minuut tikt, voor begroeting en weekstand.
  let now = $state(Date.now());

  $effect(() => {
    const onHash = (e?: HashChangeEvent) => {
      try {
        const from = e?.oldURL?.split('#')[1] ?? '';
        if (location.hash.startsWith('#taak-')) sessionStorage.setItem('kompas.from', from === 'taken' ? 'taken' : 'vandaag');
      } catch {
        // sessionStorage niet beschikbaar: dan terug naar Vandaag.
      }
      tab = fromHash();
      taskId = taskFromHash();
      checkin = location.hash === '#checkin';
      tasksView = location.hash === '#taken';
      page = location.hash.slice(1);
      modules = false;
      scrollTo(0, 0);
    };
    addEventListener('hashchange', onHash);
    tickRepeats();
    refreshCalendars();
    refreshPartner();
    let ticks = 0;
    const id = setInterval(() => {
      now = Date.now();
      tickRepeats(now);
      refreshCalendars();
      if (++ticks % 4 === 0) refreshPartner();
      notifyNow(now);
    }, 15_000);
    notifyNow(Date.now());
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

  // Rustige weergave: minder kleur en beweging.
  $effect(() => {
    if (app.settings.calm) document.documentElement.dataset.calm = '';
    else delete document.documentElement.dataset.calm;
  });
</script>

<main>
  {#if page === 'slaap'}
    <Sleep />
  {:else if page === 'medicatie'}
    <Meds />
  {:else if page === 'dagboek'}
    <Journal />
  {:else if page === 'wachtrij'}
    <Thoughts />
  {:else if page === 'overwinningen'}
    <Wins {now} />
  {:else if page === 'oppeppers'}
    <Boosts />
  {:else if page === 'vertrek'}
    <Leave {now} />
  {:else if page === 'focus'}
    <Focus />
  {:else if page === 'terugblik'}
    <Review {now} />
  {:else if page === 'ochtend'}
    <Morning {now} />
  {:else if page === 'wachtkamer'}
    <Wait {now} />
  {:else if page === 'samen'}
    <Together {now} />
  {:else if page === 'plekjes'}
    <Places />
  {:else if page === 'gewoonte'}
    <HabitSeed {now} />
  {:else if page === 'seintje'}
    <Nudge />
  {:else if page === 'eten'}
    <Food {now} />
  {:else if page === 'bewegen'}
    <Movement {now} />
  {:else if page === 'huishouden'}
    <House {now} />
  {:else if page === 'geld'}
    <Money {now} />
  {:else if page === 'waar'}
    <Spots />
  {:else if page === 'hyperfocus'}
    <Hyperfocus {now} />
  {:else if page === 'pauze'}
    <Pause {now} />
  {:else if page === 'mensen'}
    <People {now} />
  {:else if page === 'routines'}
    <Routines {now} />
  {:else if page === 'relatie'}
    <Relation {now} />
  {:else if page === 'agenda'}
    <Agenda />
  {:else if page === 'partner'}
    <Partner />
  {:else if tasksView}
    <Tasks />
  {:else if checkin}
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
<GuardAlarm {now} />

<style>
  main {
    max-width: 480px;
    margin: 0 auto;
    padding: calc(22px + env(safe-area-inset-top)) 20px calc(100px + env(safe-area-inset-bottom));
  }
</style>
