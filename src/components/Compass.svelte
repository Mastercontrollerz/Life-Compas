<script lang="ts">
  import { DIRECTIONS, STEPS, type DirectionId } from '../lib/directions';
  import { t, dirName } from '../lib/store.svelte';

  let {
    levels,
    active,
    chosen,
    onpick
  }: {
    levels: Record<DirectionId, number>;
    active: DirectionId | null;
    chosen: DirectionId | null;
    onpick: (id: DirectionId) => void;
  } = $props();

  const C = 120;
  const pt = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(C + r * Math.cos(a)).toFixed(1)} ${(C + r * Math.sin(a)).toFixed(1)}`;
  };
  // Eén boogvormige trede: van straal r1 tot r2, 72 graden breed.
  const arc = (ang: number, r1: number, r2: number) =>
    `M ${pt(ang - 36, r2)} A ${r2} ${r2} 0 0 1 ${pt(ang + 36, r2)} L ${pt(ang + 36, r1)} A ${r1} ${r1} 0 0 0 ${pt(ang - 36, r1)} Z`;

  const segs = DIRECTIONS.flatMap((d) =>
    Array.from({ length: STEPS }, (_, j) => ({ dir: d.id, j, path: arc(d.angle, 26 + j * 17, 37 + j * 17) }))
  );

  let label = $derived(
    t('compass.label', {
      list: DIRECTIONS.map((d) => `${dirName(d.id)} ${t('compass.of', { n: levels[d.id] })}`).join(', ')
    })
  );
</script>

<div class="compass">
  <svg viewBox="0 0 240 240" role="img" aria-label={label}>
    {#each segs as s (s.dir + s.j)}
      {@const on = s.j < levels[s.dir]}
      <path
        d={s.path}
        class:on
        class:dim={active !== null && active !== s.dir}
        style="--c: var(--{s.dir})"
      />
    {/each}
    <circle cx="120" cy="120" r="5" />
  </svg>

  {#each DIRECTIONS as d (d.id)}
    <button
      class="lbl {d.id}"
      aria-pressed={chosen === d.id}
      style="color: var(--{d.id}-ink)"
      onclick={() => onpick(d.id)}
    >
      <span class="name">{d.id === 'vrienden' ? t('dir.vrienden.short') : dirName(d.id)}</span>
      <span class="lvl">{t('compass.of', { n: levels[d.id] })}</span>
    </button>
  {/each}
</div>

<style>
  .compass {
    display: grid;
    grid-template-columns: minmax(76px, 1fr) minmax(0, 210px) minmax(76px, 1fr);
    grid-template-rows: auto auto auto;
    align-items: center;
    justify-items: center;
    max-width: 380px;
    margin: 0 auto;
  }
  svg {
    grid-area: 2 / 2;
    width: 100%;
    max-width: 210px;
    aspect-ratio: 1;
    overflow: visible;
  }
  path {
    fill: none;
    stroke: var(--c);
    stroke-width: 1.5;
    stroke-linejoin: round;
    opacity: var(--seg-empty);
    transition:
      fill 0.5s ease,
      opacity 0.5s ease,
      stroke-width 0.5s ease;
  }
  path.on {
    fill: var(--c);
    stroke-width: 4;
    opacity: 1;
  }
  path.on.dim {
    opacity: var(--seg-dim);
  }
  circle {
    fill: var(--ink);
  }
  .lbl {
    min-height: 44px;
    padding: 2px 4px;
    border: 0;
    border-radius: 12px;
    background: none;
    font-size: 15px;
    line-height: 1.15;
    font-weight: 800;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .lbl[aria-pressed='true'] .name {
    text-decoration: underline;
    text-underline-offset: 4px;
    text-decoration-thickness: 2px;
  }
  .name {
    white-space: pre;
  }
  .lvl {
    font-size: 12px;
    font-weight: 600;
    color: var(--muted);
  }
  .zelfzorg {
    grid-area: 1 / 2;
    margin-bottom: -6px;
    align-items: center;
    text-align: center;
  }
  .geliefde {
    grid-area: 2 / 3;
    justify-self: start;
    align-items: flex-start;
    text-align: left;
  }
  .werk {
    grid-area: 3 / 2;
    margin-top: -6px;
    align-items: center;
    text-align: center;
  }
  .vrienden {
    grid-area: 2 / 1;
    justify-self: end;
    align-items: flex-end;
    text-align: right;
  }
</style>
