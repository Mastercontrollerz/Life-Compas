// Regelgebaseerde kern van Kompas. Geen AI: alleen vaste, uitlegbare regels.
import { DIRECTIONS, STEPS, type DirectionId } from './directions';
import { SUGGESTIONS, type Daypart } from './suggestions';

export interface DoneItem {
  dir: DirectionId;
  /** Id van de suggestie, als het via "Wat nu?" ging. */
  sid?: string;
  /** Eigen titel (bij een stapje van een taak). */
  title?: string;
  at: number;
}

/** Iets dat "Wat nu?" kan voorstellen: een vaste suggestie of een stapje van een taak. */
export interface Candidate {
  id: string;
  dir: DirectionId;
  minutes: number;
  when?: Daypart[];
  /** Sleutel voor uitstellen (een hele taak tegelijk). Standaard het id. */
  key?: string;
  /** Eigen titel; zonder titel komt de tekst uit i18n. */
  title?: string;
  taskId?: string;
  taskTitle?: string;
  /** Herinnering voor medicatie op dit tijdstip. */
  medTime?: string;
  /** Extra voorrang (bijvoorbeeld als je te weinig slaapt). */
  boost?: number;
}

/** Herinneringen (zoals medicatie) gaan voor: die hangen aan een tijd. */
export const REMINDER_BONUS = 10;

/** Eigen taken krijgen een klein voordeel: je hebt ze zelf belangrijk gevonden. */
export const TASK_BONUS = 0.15;

export interface EngineState {
  done: DoneItem[];
  /** Suggestie-id -> tijdstip tot wanneer hij is uitgesteld. */
  postponed: Record<string, number>;
  /** Hoeveel keer per week een richting "vol" is (5 treden). */
  targets: Record<DirectionId, number>;
}

export const DEFAULT_TARGETS: Record<DirectionId, number> = {
  zelfzorg: 5,
  geliefde: 5,
  werk: 5,
  vrienden: 5
};

export const POSTPONE_MS = 2 * 60 * 60 * 1000;

/** Maandag 00:00 (lokale tijd) van de week waarin `now` valt. */
export function weekStart(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const sinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - sinceMonday);
  return d.getTime();
}

export function dayStart(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Dag verschuiven in lokale tijd (houdt rekening met zomertijd). */
export function addDays(ts: number, days: number): number {
  const d = new Date(ts);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export function daypart(now: number): Daypart {
  const h = new Date(now).getHours();
  if (h < 12) return 'ochtend';
  if (h < 18) return 'middag';
  return 'avond';
}

/** Treden (0 tot en met 5) per richting voor de week waarin `now` valt. */
export function levels(state: EngineState, now: number): Record<DirectionId, number> {
  const from = weekStart(now);
  const to = addDays(from, 7);
  const out = {} as Record<DirectionId, number>;
  for (const d of DIRECTIONS) {
    const count = state.done.filter((x) => x.dir === d.id && x.at >= from && x.at < to).length;
    const target = Math.max(1, state.targets[d.id] ?? STEPS);
    out[d.id] = Math.min(STEPS, Math.floor((count * STEPS) / target));
  }
  return out;
}

export type Reason =
  | { kind: 'lowest'; dir: DirectionId; level: number }
  | { kind: 'chosen'; dir: DirectionId; level: number }
  | { kind: 'balance'; dir: DirectionId; level: number }
  | { kind: 'full'; dir: DirectionId };

export interface Pick {
  suggestion: Candidate;
  reason: Reason;
}

export type Energy = 'laag' | 'midden' | 'hoog';

export interface PickOptions {
  /** Al getoonde suggesties in deze reeks "Iets anders". */
  skip?: string[];
  /** Alleen uit deze richting kiezen (na tikken op het kompas). */
  dir?: DirectionId;
  /** Energie van vandaag: bij weinig energie alleen korte dingen. */
  energy?: Energy;
  /** Slechte-dag-modus: alleen heel kleine dingen, zelfzorg eerst. */
  rough?: boolean;
  /** Wachtkamer: hoogstens zoveel minuten (tot een afspraak). */
  limit?: number;
}

/** Langste duur (minuten) die Kompas voorstelt bij deze energie of modus. */
export function maxMinutes(opts: PickOptions): number {
  const base = opts.rough ? 5 : opts.energy === 'laag' ? 10 : Infinity;
  return Math.min(base, opts.limit ?? Infinity);
}

/**
 * Kies de volgende suggestie. Regels, in volgorde:
 * 1. Past bij het dagdeel, is niet uitgesteld en niet vandaag al gedaan.
 * 2. De richting met de minste treden wint, gewogen (zelfzorg telt het zwaarst).
 * 3. "Iets anders" schuift door; als alles getoond is, begint de rij opnieuw.
 */
export function pick(state: EngineState, now: number, opts: PickOptions = {}, extra: Candidate[] = []): Pick | null {
  const lv = levels(state, now);
  const part = daypart(now);
  const today = dayStart(now);
  const doneToday = new Set(state.done.filter((x) => x.at >= today && x.sid).map((x) => x.sid));
  const skip = new Set(opts.skip ?? []);

  const all: Candidate[] = [...extra, ...SUGGESTIONS];
  const limit = maxMinutes(opts);
  const base = all.filter(
    (s) =>
      (!opts.dir || s.dir === opts.dir) &&
      s.minutes <= limit &&
      (!s.when || s.when.includes(part)) &&
      !((state.postponed[s.key ?? s.id] ?? 0) > now)
  );

  // Steeds iets ruimer zoeken, zodat er bijna altijd iets is.
  const tries = [
    base.filter((s) => !doneToday.has(s.id) && !skip.has(s.id)),
    base.filter((s) => !doneToday.has(s.id)),
    base
  ];
  const pool = tries.find((list) => list.length > 0);
  if (!pool) return null;

  // Bij een zware dag of weinig energie telt zelfzorg extra zwaar.
  const care = opts.rough ? 2 : opts.energy === 'laag' ? 1.5 : 1;
  const weight = (id: DirectionId) => DIRECTIONS.find((d) => d.id === id)!.weight * (id === 'zelfzorg' ? care : 1);
  const score = (s: Candidate) =>
    weight(s.dir) * (1 - lv[s.dir] / STEPS) + (s.taskId ? TASK_BONUS : 0) + (s.medTime ? REMINDER_BONUS : 0) + (s.boost ?? 0);
  const order = (s: Candidate) => all.indexOf(s);
  const sorted = [...pool].sort((a, b) => score(b) - score(a) || order(a) - order(b));
  const suggestion = sorted[0];

  const level = lv[suggestion.dir];
  const minLevel = Math.min(...DIRECTIONS.map((d) => lv[d.id]));
  let reason: Reason;
  if (level >= STEPS) reason = { kind: 'full', dir: suggestion.dir };
  else if (opts.dir) reason = { kind: 'chosen', dir: suggestion.dir, level };
  else if (level === minLevel) reason = { kind: 'lowest', dir: suggestion.dir, level };
  else reason = { kind: 'balance', dir: suggestion.dir, level };
  return { suggestion, reason };
}

export function markDone(state: EngineState, s: Candidate, now: number): EngineState {
  const item: DoneItem = { dir: s.dir, sid: s.id, at: now };
  if (s.title) item.title = s.title;
  return { ...state, done: [...state.done, item] };
}

export function postpone(state: EngineState, s: Candidate, now: number): EngineState {
  return { ...state, postponed: { ...state.postponed, [s.key ?? s.id]: now + POSTPONE_MS } };
}

/** Oude gegevens opruimen: alleen de laatste 8 weken bewaren. */
export function prune(state: EngineState, now: number): EngineState {
  const keepFrom = weekStart(now) - 7 * 7 * 24 * 60 * 60 * 1000;
  const postponed = Object.fromEntries(Object.entries(state.postponed).filter(([, t]) => t > now));
  return { ...state, done: state.done.filter((x) => x.at >= keepFrom), postponed };
}

/** De zeven dagen (maandag tot en met zondag) met wat er die dag gedaan is. */
export function weekDays(state: EngineState, ws: number): { start: number; items: DoneItem[] }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const start = addDays(ws, i);
    const end = addDays(ws, i + 1);
    const items = state.done.filter((x) => x.at >= start && x.at < end).sort((a, b) => a.at - b.at);
    return { start, items };
  });
}

/** Korte samenvatting van de balans: wat heeft ruimte, wat loopt goed. */
export function balance(lv: Record<DirectionId, number>): { room: DirectionId[]; good: DirectionId[] } {
  const ids = DIRECTIONS.map((d) => d.id);
  return { room: ids.filter((id) => lv[id] <= 2), good: ids.filter((id) => lv[id] >= 4) };
}

/**
 * Op welke weekdag (0 = maandag) lukt een richting het vaakst?
 * Alleen als er genoeg gegevens zijn (minstens 3 keer), één dag duidelijk wint
 * en dat in minstens twee weken zo was.
 */
export function bestWeekday(state: EngineState, dir: DirectionId): number | null {
  const counts = Array(7).fill(0) as number[];
  const items = state.done.filter((x) => x.dir === dir);
  if (items.length < 3) return null;
  for (const x of items) counts[(new Date(x.at).getDay() + 6) % 7]++;
  const max = Math.max(...counts);
  if (counts.filter((c) => c === max).length > 1 || max < 2) return null;
  const best = counts.indexOf(max);
  // Pas een patroon als het in minstens twee verschillende weken gebeurde.
  const weeks = new Set(items.filter((x) => (new Date(x.at).getDay() + 6) % 7 === best).map((x) => weekStart(x.at)));
  return weeks.size >= 2 ? best : null;
}

/** Datum als sleutel (lokale tijd), bijvoorbeeld 2026-12-17. */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Wat vandaag is uitgesteld met "Later" (en nog niet gedaan). */
export function postponedToday(state: EngineState, now: number): string[] {
  const today = dayStart(now);
  return Object.entries(state.postponed)
    .filter(([, until]) => until - POSTPONE_MS >= today && until - POSTPONE_MS <= now)
    .map(([key]) => key);
}

export type LaterChoice = 'morgen' | 'week' | 'laat';

/** Avond-check-in: een uitgesteld ding naar een beter moment schuiven. */
export function reschedule(state: EngineState, key: string, choice: LaterChoice, now: number): EngineState {
  const tomorrow = addDays(dayStart(now), 1);
  const until =
    choice === 'morgen' ? tomorrow + 8 * 3600_000 : choice === 'week' ? addDays(tomorrow, 2) + 8 * 3600_000 : addDays(dayStart(now), 7);
  return { ...state, postponed: { ...state.postponed, [key]: until } };
}

export interface WorkHours {
  /** Werkdagen, 0 = maandag. */
  days: number[];
  /** Begin en einde in minuten na middernacht. */
  from: number;
  to: number;
}

/** Is de gebruiker nu aan het werk? Dan laat Kompas hem met rust. */
export function atWork(work: WorkHours | null | undefined, now: number): boolean {
  if (!work || !work.days.length || work.to <= work.from) return false;
  const d = new Date(now);
  const day = (d.getDay() + 6) % 7;
  const min = d.getHours() * 60 + d.getMinutes();
  return work.days.includes(day) && min >= work.from && min < work.to;
}
