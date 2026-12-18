<script lang="ts">
  // Koppeling met je partner of dierbaarste: samen-momenten voorstellen en goedkeuren.
  import { onMount } from 'svelte';
  import BackLink from '../../components/BackLink.svelte';
  import { refreshPartner } from '../../lib/calendar.svelte';
  import { locale } from '../../lib/i18n';
  import { app, dirName, setPairView, setPartner, t } from '../../lib/store.svelte';
  import { addItem, answer, createPair, feedLink, hasServer, joinPair, leavePair, newCode, ownServer, propose, removeItem } from '../../lib/sync';

  let server = $state<boolean | null>(null);
  let myName = $state('');
  let code = $state('');
  let joinServer = $state(ownServer());
  let error = $state('');
  let busy = $state(false);
  let what = $state('');
  let date = $state('');
  let from = $state('14:00');
  let to = $state('17:00');
  let itemText = $state('');
  let feed = $state('');
  let sure = $state(false);

  onMount(async () => {
    server = await hasServer(ownServer());
    const d = new Date(Date.now() + 86_400_000);
    date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await refreshPartner();
  });

  let view = $derived(app.pairCache);
  let other = $derived(view?.members.find((m) => m.id !== view.me) ?? null);
  const when = (s: number, e: number) =>
    `${new Date(s).toLocaleDateString(locale(app.settings.lang), { weekday: 'short', day: 'numeric', month: 'short' })}, ${new Date(s).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' })} – ${new Date(e).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' })}`;

  async function run(fn: () => Promise<void>) {
    error = '';
    busy = true;
    try {
      await fn();
    } catch (e) {
      error = (e as Error).message;
    }
    busy = false;
  }
  const start = () =>
    run(async () => {
      const r = await createPair(ownServer(), myName);
      setPartner({ server: ownServer(), pairId: r.pairId, token: r.token }, r);
    });
  const join = () =>
    run(async () => {
      const r = await joinPair(joinServer, code, myName);
      setPartner({ server: joinServer, pairId: r.pairId, token: r.token }, r);
    });
  const sendProposal = (e: SubmitEvent) => {
    e.preventDefault();
    run(async () => {
      const s = new Date(`${date}T${from}`).getTime();
      const en = new Date(`${date}T${to}`).getTime();
      if (!(en > s)) throw new Error(t('partner.badtime'));
      setPairView(await propose(app.partner!, what, s, en));
      what = '';
    });
  };
  const reply = (id: string, status: 'ja' | 'nee' | 'weg') => run(async () => setPairView(await answer(app.partner!, id, status)));
  const leave = () => {
    if (!sure) {
      sure = true;
      return;
    }
    run(async () => {
      await leavePair(app.partner!).catch(() => {});
      setPartner(null);
      sure = false;
    });
  };
  const share = async (text: string) => {
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch {
      // Niet gedeeld.
    }
  };
</script>

<div class="mod">
  <BackLink />
  <h1>{t('partner.title')}</h1>
  <p class="intro">{t('partner.intro', { dir: dirName('geliefde').toLowerCase() })}</p>

  {#if !app.partner}
    {#if server === false}
      <section class="card"><p class="muted" style="margin: 0">{t('partner.noserver')}</p></section>
    {/if}
    <section class="card">
      <label class="field" for="pa-name">{t('partner.myname')}</label>
      <input id="pa-name" class="in" bind:value={myName} placeholder={t('partner.myname.ph')} />
      <h2 style="margin-top: 16px">{t('partner.start')}</h2>
      <p class="muted" style="margin-top: 0">{t('partner.start.text')}</p>
      <button class="big save" onclick={start} disabled={busy || server === false}>{t('partner.makecode')}</button>
    </section>
    <form class="card" onsubmit={(e) => { e.preventDefault(); join(); }}>
      <h2>{t('partner.join')}</h2>
      <label class="field" for="pa-code" style="margin-top: 8px">{t('partner.code')}</label>
      <input id="pa-code" class="in code" bind:value={code} placeholder="ABCD2345" autocomplete="off" required />
      <label class="field" for="pa-server" style="margin-top: 10px">{t('partner.server')}</label>
      <input id="pa-server" class="in" type="url" bind:value={joinServer} required />
      <p class="muted">{t('partner.server.hint')}</p>
      <button class="big save" type="submit" disabled={busy}>{t('partner.join.go')}</button>
    </form>
  {:else if view}
    <section class="card">
      {#if other}
        <h2>{t('partner.with', { name: other.name })}</h2>
        <p class="muted" style="margin-top: 0">{t('partner.with.text')}</p>
      {:else}
        <h2>{t('partner.waiting')}</h2>
        {#if view.code}
          <p class="bigcode">{view.code}</p>
          <p class="muted">{t('partner.give', { server: app.partner.server })}</p>
          <button class="pill" onclick={() => share(t('partner.invite', { code: view.code!, server: app.partner!.server }))}>{t('partner.share')}</button>
        {:else}
          <button class="pill" onclick={() => run(async () => setPairView(await newCode(app.partner!)))}>{t('partner.newcode')}</button>
        {/if}
      {/if}
    </section>

    {#if other}
      <section class="card">
        <h2>{t('partner.proposals')}</h2>
        {#if !view.proposals.length}<p class="muted" style="margin-top: 0">{t('partner.none')}</p>{/if}
        <ul class="list">
          {#each [...view.proposals].reverse() as p (p.id)}
            {@const mine = p.from === view.me}
            <li class="item">
              <span class="tx"><b>{p.what}</b><small>{when(p.start, p.end)} · {mine ? t('partner.byme') : t('partner.byother', { name: other.name })} · {t(`partner.st.${p.status}`)}</small></span>
              <span class="acts">
                {#if !mine && p.status === 'open'}
                  <button class="pill yes" onclick={() => reply(p.id, 'ja')}>{t('partner.yes')}</button>
                  <button class="pill" onclick={() => reply(p.id, 'nee')}>{t('partner.no')}</button>
                {:else if mine}
                  <button class="pill" aria-label="{t('thought.remove')}: {p.what}" onclick={() => reply(p.id, 'weg')}>✕</button>
                {/if}
              </span>
            </li>
          {/each}
        </ul>
      </section>

      <form class="card" onsubmit={sendProposal}>
        <h2>{t('partner.propose')}</h2>
        <label class="field" for="pa-what" style="margin-top: 8px">{t('partner.what')}</label>
        <input id="pa-what" class="in" bind:value={what} placeholder={t('partner.what.ph')} required />
        <div class="three">
          <label class="field wide">{t('partner.date')}<input type="date" bind:value={date} required /></label>
          <label class="field">{t('partner.from')}<input type="time" bind:value={from} required /></label>
          <label class="field">{t('partner.to')}<input type="time" bind:value={to} required /></label>
        </div>
        <button class="big save" type="submit" disabled={busy}>{t('partner.send')}</button>
      </form>

      <section class="card">
        <h2>{t('partner.list')}</h2>
        <ul class="list">
          {#each view.items as it (it.id)}
            <li><span class="tx">{it.text}</span><button class="pill" aria-label="{t('thought.remove')}: {it.text}" onclick={() => run(async () => setPairView(await removeItem(app.partner!, it.id)))}>✕</button></li>
          {/each}
        </ul>
        <form class="add" style="margin-top: 8px" onsubmit={(e) => { e.preventDefault(); run(async () => { setPairView(await addItem(app.partner!, itemText)); itemText = ''; }); }}>
          <label class="sr-only" for="pa-item">{t('partner.list.add')}</label>
          <input id="pa-item" class="in" bind:value={itemText} placeholder={t('partner.list.add')} required />
          <button type="submit">{t('wins.save')}</button>
        </form>
      </section>

      <section class="card">
        <h2>{t('partner.feed')}</h2>
        <p class="muted" style="margin-top: 0">{t('partner.feed.text')}</p>
        {#if feed}
          <p class="feed">{feed}</p>
          <button class="pill" onclick={() => share(feed)}>{t('partner.copy')}</button>
        {:else}
          <button class="pill" onclick={() => run(async () => { feed = await feedLink(app.partner!); })}>{t('partner.feed.make')}</button>
        {/if}
      </section>
    {/if}

    <button class="pill leave" onclick={leave}>{sure ? t('habit.sure') : t('partner.leave')}</button>
  {/if}
  {#if error}<p class="err" role="alert">{error}</p>{/if}
</div>

<style>
  .code {
    text-transform: uppercase;
    letter-spacing: 0.15em;
    font-weight: 800;
  }
  .bigcode {
    margin: 8px 0 0;
    font-size: 32px;
    font-weight: 800;
    letter-spacing: 0.15em;
    text-align: center;
  }
  .three .wide {
    grid-column: 1 / -1;
  }
  .three {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 10px;
  }
  .item {
    flex-wrap: wrap;
  }
  .item .tx {
    flex: 1 1 60%;
  }
  .acts {
    display: flex;
    gap: 6px;
    margin-left: auto;
  }
  .yes {
    background: var(--zelfzorg);
    color: var(--on-accent);
  }
  .feed {
    margin: 8px 0;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--field);
    font-size: 13px;
    overflow-wrap: anywhere;
  }
  .leave {
    display: block;
    margin: 18px auto 0;
  }
  .err {
    margin: 12px 4px 0;
    color: var(--geliefde-ink, var(--ink));
    font-weight: 700;
  }
</style>
