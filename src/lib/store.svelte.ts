// Alle gegevens blijven op dit toestel (localStorage). Later komt hier sync bij.
import { DEFAULT_TARGETS, addDays, prune, weekStart, type DoneItem, type EngineState } from './engine';
import { SUGGESTIONS } from './suggestions';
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

/** Voorbeeldweek om het kompas en het weekoverzicht te laten zien. */
export function fillDemo(now = Date.now()) {
  const ws = weekStart(now);
  const today = (new Date(now).getDay() + 6) % 7;
  // [dag (0 = ma), uur, minuut, suggestie]
  const plan: [number, number, number, string][] = [
    [0, 20, 0, 'hobby-kwartier'],
    [0, 21, 30, 'lief-bericht'],
    [1, 10, 0, 'wandelen'],
    [1, 19, 30, 'familie-bellen'],
    [2, 9, 30, 'een-taakje'],
    [2, 20, 0, 'samen-thee'],
    [3, 9, 0, 'inbox-leeg'],
    [3, 9, 15, 'vriend-bericht'],
    [3, 9, 30, 'samen-plannen'],
    [3, 9, 45, 'hobby-kwartier']
  ];
  const done: DoneItem[] = plan.map(([day, h, m, sid]) => {
    const d = new Date(addDays(ws, Math.min(day, today)));
    d.setHours(h, m, 0, 0);
    const at = Math.min(d.getTime(), now - 60_000);
    return { dir: SUGGESTIONS.find((x) => x.id === sid)!.dir, sid, at };
  });
  // Eerdere weken: zelfzorg lukte vaak op dinsdag (voor "Wat opvalt").
  for (let w = 1; w <= 3; w++) {
    const d = new Date(addDays(ws, 1 - 7 * w));
    d.setHours(10, 0, 0, 0);
    done.push({ dir: 'zelfzorg', sid: 'wandelen', at: d.getTime() });
  }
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
