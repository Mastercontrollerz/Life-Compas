// Alle gegevens blijven op dit toestel (localStorage). Later komt hier sync bij.
import { DEFAULT_TARGETS, prune, type EngineState } from './engine';
import { translate, type Lang } from './i18n';
import type { DirectionId } from './directions';

export type Theme = 'auto' | 'licht' | 'donker';

export interface InboxItem {
  id: string;
  text: string;
  at: number;
}

interface Saved {
  v: 1;
  engine: EngineState;
  inbox: InboxItem[];
  settings: { theme: Theme; lang: Lang };
}

const KEY = 'kompas.v1';

function fresh(): Saved {
  // Nederlands is de standaard; Engels kies je onder Jij.
  const lang: Lang = 'nl';
  return {
    v: 1,
    engine: { done: [], postponed: {}, targets: { ...DEFAULT_TARGETS } },
    inbox: [],
    settings: { theme: 'auto', lang }
  };
}

function load(): Saved {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const s = JSON.parse(raw) as Partial<Saved>;
    return {
      v: 1,
      engine: {
        done: Array.isArray(s.engine?.done) ? s.engine!.done : [],
        postponed: s.engine?.postponed ?? {},
        targets: { ...DEFAULT_TARGETS, ...(s.engine?.targets ?? {}) }
      },
      inbox: Array.isArray(s.inbox) ? s.inbox : [],
      settings: { ...base.settings, ...(s.settings ?? {}) }
    };
  } catch {
    return base;
  }
}

export const app = $state<Saved>(load());
app.engine = prune(app.engine, Date.now());

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(app));
  } catch {
    // Geen opslag beschikbaar (bijv. privé-venster): de app werkt gewoon door.
  }
}

export function t(key: string, params?: Record<string, string | number>) {
  return translate(app.settings.lang, key, params);
}

export function dirName(id: DirectionId) {
  return t(`dir.${id}`);
}

export function addInbox(text: string) {
  const clean = text.trim();
  if (!clean) return;
  app.inbox.unshift({ id: crypto.randomUUID?.() ?? String(Date.now() + Math.random()), text: clean, at: Date.now() });
  save();
}

export function removeInbox(id: string) {
  app.inbox = app.inbox.filter((x) => x.id !== id);
  save();
}

/** Voorbeeldweek om het kompas te laten zien. */
export function fillDemo(now = Date.now()) {
  const counts: Record<DirectionId, number> = { zelfzorg: 1, geliefde: 3, werk: 4, vrienden: 2 };
  const done = Object.entries(counts).flatMap(([dir, n]) =>
    Array.from({ length: n }, (_, i) => ({ dir: dir as DirectionId, at: now - (i + 1) * 60_000 }))
  );
  app.engine = { ...app.engine, done, postponed: {} };
  save();
}

export function resetAll() {
  const keep = app.settings;
  const f = fresh();
  app.engine = f.engine;
  app.inbox = f.inbox;
  app.settings = keep;
  save();
}
