<script lang="ts">
  import { app, exportBackup, fillDemo, importBackup, resetAll, save, setProfile, t, type Theme } from '../lib/store.svelte';
  import { backupName } from '../lib/modules/more';
  import type { Lang } from '../lib/i18n';
  import { CHANGELOG } from '../lib/changelog';
  import { checkGitHub, installUpdate, updates } from '../lib/updates.svelte';
  import { askPermission, canNotify } from '../lib/notify';
  import { notifyNow } from '../lib/notify-run';

  let notifyNote = $state('');
  async function toggleNotify(on: boolean) {
    notifyNote = '';
    if (on && !(await askPermission())) {
      app.settings.notify = false;
      notifyNote = t('notify.denied');
      save();
      return;
    }
    app.settings.notify = on;
    save();
    // Wat nu al openstaat niet meteen melden.
    if (on) notifyNow(Date.now(), true);
  }

  let { onlook }: { onlook: () => void } = $props();
  let sure = $state(false);
  let demoNote = $state('');
  let backupNote = $state('');

  function download() {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupName(Date.now());
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    backupNote = t('backup.made');
  }
  async function restore(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    const text = await file.text();
    if (importBackup(text)) location.reload();
    else backupNote = t('backup.bad');
  }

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
  <h2>{t('jij.quiet')}</h2>
  <label class="switch">
    <input type="checkbox" checked={!!app.settings.calm} onchange={(e) => { app.settings.calm = e.currentTarget.checked; save(); }} />
    <span>{t('jij.calm')}</span>
  </label>
  <p class="hint">{t('jij.calm.hint')}</p>
  <label class="switch">
    <input type="checkbox" checked={!!app.settings.notify} disabled={!canNotify()} onchange={(e) => toggleNotify(e.currentTarget.checked)} />
    <span>{t('notify.on')}</span>
  </label>
  <p class="hint">{notifyNote || (canNotify() ? t('notify.hint') : t('notify.unsupported'))}</p>
  <p class="hint">{t('jij.menu.hint')}</p>
</section>

<section>
  <h2>{t('jij.day')}</h2>
  <a class="pill wide link" href="#checkin">{t('jij.checkin')}</a>
  <button class="pill wide" onclick={() => setProfile({ onboarded: false })}>{t('jij.intro')}</button>
</section>

<section>
  <h2>{t('backup.title')}</h2>
  <p class="hint">{t('backup.text')}</p>
  <button class="pill wide" onclick={download}>{t('backup.make')}</button>
  <label class="pill wide filebtn">
    {t('backup.restore')}
    <input type="file" accept="application/json,.json" onchange={restore} />
  </label>
  <p class="hint">{backupNote || t('backup.restore.hint')}</p>
</section>

<section>
  <h2>{t('jij.try')}</h2>
  <button class="pill wide" onclick={() => { fillDemo(); demoNote = '✓'; }}>{t('jij.demo')} {demoNote}</button>
  <p class="hint">{t('jij.demo.hint')}</p>
  <button class="pill wide" onclick={reset}>{sure ? t('jij.reset.confirm') : t('jij.reset')}</button>
  <p class="hint">{t('jij.reset.hint')}</p>
</section>

<section id="updates">
  <h2>{t('up.title')}</h2>
  <p class="hint">{t('up.version', { v: __APP_VERSION__ })}</p>
  {#if updates.ready}
    <p class="news-flag">{t('up.ready')}</p>
    <button class="pill wide strong" onclick={installUpdate}>{t('up.install')}</button>
  {/if}
  <label class="switch">
    <input type="checkbox" checked={app.settings.autoUpdate} onchange={(e) => { app.settings.autoUpdate = e.currentTarget.checked; save(); if (app.settings.autoUpdate && updates.ready) installUpdate(); }} />
    <span>{t('up.auto')}</span>
  </label>
  <p class="hint">{t('up.auto.hint')}</p>
  <button class="pill wide" onclick={() => checkGitHub(true)} disabled={updates.checking}>{updates.checking ? t('up.checking') : t('up.check')}</button>
  {#if updates.latest}
    <p class="hint">{t('up.server', { v: updates.latest.version })}</p>
    <pre><code>git pull && docker compose up -d --build</code></pre>
    {#if updates.latest.url}<p class="hint"><a href={updates.latest.url}>{t('up.server.link')}</a></p>{/if}
  {:else if updates.error}
    <p class="hint">{t('up.error')}</p>
  {:else if app.settings.lastCheck && !updates.ready}
    <p class="hint">{t('up.uptodate')}</p>
  {/if}
  <p class="hint small">{t('up.privacy')}</p>
</section>

<section id="nieuw">
  <h2>{t('up.news')}</h2>
  {#each CHANGELOG as r, k (r.version)}
    <details open={k === 0}>
      <summary>{t('up.newsVersion', { v: r.version })} <small>{new Date(r.date).toLocaleDateString(app.settings.lang === 'nl' ? 'nl-NL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</small></summary>
      <ul>
        {#each r.items as it, i (i)}<li>{it[app.settings.lang]}</li>{/each}
      </ul>
    </details>
  {/each}
</section>

<section>
  <h2>{t('jij.about')}</h2>
  <p class="hint">{t('jij.version', { v: __APP_VERSION__ })} · <a href="https://github.com/Mastercontrollerz/Life-Compas">GitHub</a></p>
</section>

<style>
  .filebtn {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
  .filebtn input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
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
    padding: 0 6px;
    font-size: 15px;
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
  .small {
    font-size: 13px;
  }
  .strong {
    background: var(--ink);
    color: var(--bg);
    font-weight: 800;
  }
  .news-flag {
    margin: 10px 0 0;
    font-weight: 800;
    color: var(--zelfzorg-ink);
  }
  .switch {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    margin-top: 8px;
    font-weight: 700;
  }
  .switch input {
    width: 22px;
    height: 22px;
    accent-color: var(--zelfzorg-ink);
  }
  pre {
    margin: 8px 0 0;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--chip);
    overflow-x: auto;
    font-size: 13px;
  }
  details {
    border-top: 1px solid var(--line);
    padding: 10px 0;
  }
  details:first-of-type {
    border-top: 0;
  }
  summary {
    font-weight: 800;
    cursor: pointer;
    min-height: 32px;
  }
  summary small {
    font-weight: 400;
    color: var(--muted);
    margin-left: 6px;
  }
  details ul {
    margin: 6px 0 0;
    padding-left: 20px;
    color: var(--muted);
    font-size: 15px;
  }
  details li {
    margin: 4px 0;
  }
  .link {
    display: flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
  }
</style>
