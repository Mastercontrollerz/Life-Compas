<script lang="ts">
  // Eten: even bijhouden of je gegeten en gedronken hebt. Geen calorieën, geen oordeel.
  import BackLink from '../../components/BackLink.svelte';
  import { dayKey } from '../../lib/engine';
  import { EASY_FOOD, MEALS, missedMeal } from '../../lib/modules/home';
  import { addWater, app, t, toggleMeal } from '../../lib/store.svelte';

  let { now }: { now: number } = $props();
  let key = $derived(dayKey(now));
  let day = $derived(app.food[key] ?? { meals: [], water: 0 });
  let missed = $derived(missedMeal(day, now));
  let idea = $state<string | null>(null);
  function pickIdea() {
    const list = EASY_FOOD[app.settings.lang].filter((x) => x !== idea);
    idea = list[Math.floor(Math.random() * list.length)];
  }
</script>

<div class="mod">
  <BackLink />
  <h1>{t('food.title')}</h1>
  <p class="intro">{t('food.intro')}</p>

  <section class="card">
    <h2>{t('food.today')}</h2>
    <div class="meals">
      {#each MEALS as m (m)}
        <button class="meal" aria-pressed={day.meals.includes(m)} onclick={() => toggleMeal(m, key)}>
          <span class="box" aria-hidden="true">{day.meals.includes(m) ? '✓' : ''}</span>{t(`food.${m}`)}
        </button>
      {/each}
    </div>
    {#if missed}<p class="muted">{t('food.missed', { meal: t(`food.${missed}`).toLowerCase() })}</p>{/if}
  </section>

  <section class="card">
    <h2>{t('food.water')}</h2>
    <div class="water">
      <button class="pill round" aria-label={t('food.water.less')} onclick={() => addWater(-1, key)}>−</button>
      <p class="glasses" aria-live="polite">{t('food.glasses', { n: day.water })}</p>
      <button class="pill round" aria-label={t('food.water.more')} onclick={() => addWater(1, key)}>+</button>
    </div>
    <div class="drops" aria-hidden="true">
      {#each Array(8) as _, i (i)}<span class:full={i < day.water}></span>{/each}
    </div>
  </section>

  <section class="card">
    <h2>{t('food.idea.title')}</h2>
    <p class="muted">{t('food.idea.text')}</p>
    <button class="big save" onclick={pickIdea}>{t('food.idea.pick')}</button>
    {#if idea}<p class="idea" role="status">{idea}</p>{/if}
  </section>
</div>

<style>
  .meals {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 8px;
  }
  .meal {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 56px;
    padding: 0 12px;
    border: 0;
    border-radius: 16px;
    background: var(--chip);
    color: var(--ink);
    font-size: 16px;
    font-weight: 700;
  }
  .meal[aria-pressed='true'] {
    background: color-mix(in srgb, var(--zelfzorg) 22%, var(--chip));
  }
  .box {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 2px solid var(--zelfzorg);
    display: grid;
    place-items: center;
    font-size: 14px;
  }
  [aria-pressed='true'] .box {
    background: var(--zelfzorg);
    color: var(--on-accent);
  }
  .water {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
  }
  .round {
    width: 52px;
    height: 52px;
    font-size: 24px;
    padding: 0;
  }
  .glasses {
    margin: 0;
    font-size: 20px;
    font-weight: 800;
  }
  .drops {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 6px;
    margin-top: 12px;
  }
  .drops span {
    height: 22px;
    border-radius: 6px 6px 10px 10px;
    background: var(--chip);
  }
  .drops .full {
    background: var(--vrienden);
  }
  .idea {
    margin: 14px 0 0;
    font-size: 18px;
    font-weight: 800;
    text-align: center;
  }
</style>
