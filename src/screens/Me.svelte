<script lang="ts">
  import { app, fillDemo, resetAll, save, t, type Theme } from '../lib/store.svelte';
  import type { Lang } from '../lib/i18n';

  let { onlook }: { onlook: () => void } = $props();
  let sure = $state(false);
  let demoNote = $state('');

  const themes: Theme[] = ['auto', 'licht', 'donker'];
  const langs: { id: Lang; label: string }[] = [
    { id: 'nl', label: 'Nederlands' },
    { id: 'en', label: 'English' }
  ];

  function setTheme(th: Theme) {
    app.settings.theme = th;
    save();
    onlook();
  }
  function setLang(l: Lang) {
    app.settings.lang = l;
    document.documentElement.lang = l;
    save();
  }
  function reset() {
    if (!sure) {
      sure = true;
      return;
    }
    resetAll();
    sure = false;
  }
</script>

<h1>{t('jij.title')}</h1>

<section>
  <h2>{t('jij.look')}</h2>
  <p class="label" id="theme-l">{t('jij.theme')}</p>
  <div class="seg" role="radiogroup" aria-labelledby="theme-l">
    {#each themes as th (th)}
      <button role="radio" aria-checked={app.settings.theme === th} onclick={() => setTheme(th)}>{t(`jij.theme.${th}`)}</button>
    {/each}
  </div>
  <p class="label" id="lang-l">{t('jij.lang')}</p>
  <div class="seg" role="radiogroup" aria-labelledby="lang-l">
    {#each langs as l (l.id)}
      <button role="radio" aria-checked={app.settings.lang === l.id} onclick={() => setLang(l.id)}>{l.label}</button>
    {/each}
  </div>
</section>

<section>
  <h2>{t('jij.try')}</h2>
  <button class="pill wide" onclick={() => { fillDemo(); demoNote = '✓'; }}>{t('jij.demo')} {demoNote}</button>
  <p class="hint">{t('jij.demo.hint')}</p>
  <button class="pill wide" onclick={reset}>{sure ? t('jij.reset.confirm') : t('jij.reset')}</button>
  <p class="hint">{t('jij.reset.hint')}</p>
</section>

<section>
  <h2>{t('jij.about')}</h2>
  <p class="hint">{t('jij.version', { v: __APP_VERSION__ })} · <a href="https://github.com/Mastercontrollerz/Life-Compas">GitHub</a></p>
</section>

<style>
  h1 {
    font-size: 26px;
    font-weight: 800;
    margin: 0 0 8px;
  }
  section {
    background: var(--card);
    box-shadow: var(--card-shadow);
    border-radius: 24px;
    padding: 18px 20px;
    margin-top: 14px;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 18px;
    font-weight: 800;
  }
  .label {
    margin: 12px 0 6px;
    font-size: 14px;
    color: var(--muted);
  }
  .seg {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .seg button {
    flex: 1;
    height: 44px;
    border: 0;
    border-radius: 22px;
    background: var(--chip);
    font-weight: 600;
  }
  .seg [aria-checked='true'] {
    background: var(--ink);
    color: var(--bg);
    font-weight: 800;
  }
  .wide {
    width: 100%;
    margin-top: 8px;
  }
  .hint {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--muted);
  }
  a {
    color: inherit;
  }
</style>
