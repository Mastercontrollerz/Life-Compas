// Regelgebaseerde kern van Kompas. Geen AI: alleen vaste, uitlegbare regels.
import { DIRECTIONS, STEPS, type DirectionId } from './directions';
import { SUGGESTIONS, type Daypart, type Suggestion } from './suggestions';

export interface DoneItem {
  dir: DirectionId;
  /** Id van de suggestie, als het via "Wat nu?" ging. */
  sid?: string;
  at: number;
}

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

export function daypart(now: number): Daypart {
  const h = new Date(now).getHours();
  if (h < 12) return 'ochtend';
  if (h < 18) return 'middag';
  return 'avond';
}

/** Treden (0 tot en met 5) per richting voor deze week. */
export function levels(state: EngineState, now: number): Record<DirectionId, number> {
  const from = weekStart(now);
  const out = {} as Record<DirectionId, number>;
  for (const d of DIRECTIONS) {
    const count = state.done.filter((x) => x.dir === d.id && x.at >= from).length;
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
  suggestion: Suggestion;
  reason: Reason;
}

export interface PickOptions {
  /** Al getoonde suggesties in deze reeks "Iets anders". */
  skip?: string[];
  /** Alleen uit deze richting kiezen (na tikken op het kompas). */
  dir?: DirectionId;
}

/**
 * Kies de volgende suggestie. Regels, in volgorde:
 * 1. Past bij het dagdeel, is niet uitgesteld en niet vandaag al gedaan.
 * 2. De richting met de minste treden wint, gewogen (zelfzorg telt het zwaarst).
 * 3. "Iets anders" schuift door; als alles getoond is, begint de rij opnieuw.
 */
export function pick(state: EngineState, now: number, opts: PickOptions = {}): Pick | null {
  const lv = levels(state, now);
  const part = daypart(now);
  const today = dayStart(now);
  const doneToday = new Set(state.done.filter((x) => x.at >= today && x.sid).map((x) => x.sid));
  const skip = new Set(opts.skip ?? []);

  const base = SUGGESTIONS.filter(
    (s) =>
      (!opts.dir || s.dir === opts.dir) &&
      (!s.when || s.when.includes(part)) &&
      !((state.postponed[s.id] ?? 0) > now)
  );

  // Steeds iets ruimer zoeken, zodat er bijna altijd iets is.
  const tries = [
    base.filter((s) => !doneToday.has(s.id) && !skip.has(s.id)),
    base.filter((s) => !doneToday.has(s.id)),
    base
  ];
  const pool = tries.find((list) => list.length > 0);
  if (!pool) return null;

  const weight = (id: DirectionId) => DIRECTIONS.find((d) => d.id === id)!.weight;
  const score = (s: Suggestion) => weight(s.dir) * (1 - lv[s.dir] / STEPS);
  const order = (s: Suggestion) => SUGGESTIONS.indexOf(s);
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

export function markDone(state: EngineState, s: Suggestion, now: number): EngineState {
  return { ...state, done: [...state.done, { dir: s.dir, sid: s.id, at: now }] };
}

export function postpone(state: EngineState, s: Suggestion, now: number): EngineState {
  return { ...state, postponed: { ...state.postponed, [s.id]: now + POSTPONE_MS } };
}

/** Oude gegevens opruimen: alleen de laatste 8 weken bewaren. */
export function prune(state: EngineState, now: number): EngineState {
  const keepFrom = weekStart(now) - 7 * 7 * 24 * 60 * 60 * 1000;
  const postponed = Object.fromEntries(Object.entries(state.postponed).filter(([, t]) => t > now));
  return { ...state, done: state.done.filter((x) => x.at >= keepFrom), postponed };
}
