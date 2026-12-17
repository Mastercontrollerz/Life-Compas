// Updates: de app ziet zelf wanneer er een nieuwe versie is.
// 1. Op dit toestel: de server heeft een nieuwere versie dan wat je nu draait (service worker).
// 2. Voor de beheerder: op GitHub staat een nieuwere release dan wat de server draait.
import { compareVersions } from './changelog';
import { app, save } from './store.svelte';

export const REPO = 'Mastercontrollerz/Life-Compas';
const DAY = 24 * 60 * 60 * 1000;

export const updates = $state({
  /** Een nieuwe versie staat klaar op dit toestel. */
  ready: false,
  /** Nieuwste release op GitHub, als die nieuwer is dan deze versie. */
  latest: null as null | { version: string; url: string },
  checking: false,
  error: false
});

let apply: ((reload?: boolean) => Promise<void>) | null = null;

/** Wordt door main.ts aangeroepen zodra de service worker een update heeft. */
export function onUpdateReady(fn: (reload?: boolean) => Promise<void>) {
  apply = fn;
  updates.ready = true;
  if (app.settings.autoUpdate) installUpdate();
}

export function installUpdate() {
  apply?.(true);
}

/** Kijk op GitHub of er een nieuwere release is. Hooguit één keer per dag, tenzij je zelf zoekt. */
export async function checkGitHub(force = false) {
  const last = app.settings.lastCheck ?? 0;
  if (!force && Date.now() - last < DAY) return;
  updates.checking = true;
  updates.error = false;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (res.status === 404) {
      updates.latest = null; // Nog geen releases.
    } else if (res.ok) {
      const data = (await res.json()) as { tag_name?: string; html_url?: string };
      const v = data.tag_name ?? '';
      updates.latest = v && compareVersions(v, __APP_VERSION__) > 0 ? { version: v.replace(/^v/i, ''), url: data.html_url ?? '' } : null;
    } else {
      updates.error = true;
    }
    app.settings.lastCheck = Date.now();
    save();
  } catch {
    updates.error = true;
  } finally {
    updates.checking = false;
  }
}
