// Ochtendstart, wachtkamer, doe-het-samen, lievelingsplekjes, gewoontezaadje en seintje van een vriend.
import { addDays, dayKey, dayStart, type Candidate } from '../engine';
import type { Daypart } from '../suggestions';

/** Wachtkamer: tot wanneer, en hoeveel minuten je nog hebt (min. 5 minuten marge). */
export interface Wait {
  until: number;
  label?: string;
  /** Afspraak voorbereiden: vragen en wat je meeneemt. */
  questions?: string;
  bring?: string;
}
export const WAIT_BUFFER = 5;
export function waitMinutes(w: Wait | null, now: number): number | null {
  if (!w || w.until <= now) return null;
  return Math.max(1, Math.floor((w.until - now) / 60_000) - WAIT_BUFFER);
}

/** Iets om samen met je partner of dierbaarste te doen. */
export interface TogetherItem {
  id: string;
  text: string;
  minutes: number;
  lastDone?: number;
}
export function togetherCandidate(list: TogetherItem[], now: number): Candidate | null {
  // Het ding dat het langst geleden gedaan is (of nog nooit).
  const open = list.filter((x) => !x.lastDone || x.lastDone < dayStart(now));
  if (!open.length) return null;
  const x = [...open].sort((a, b) => (a.lastDone ?? 0) - (b.lastDone ?? 0))[0];
  return { id: `samen:${x.id}`, dir: 'geliefde', minutes: x.minutes, title: x.text, when: ['middag', 'avond'] };
}

/** Een plek waar je tot rust komt. */
export interface Place {
  id: string;
  name: string;
  note?: string;
}
export function placeCandidate(list: Place[], calm: boolean, dayIndex: number): Candidate | null {
  if (!calm || !list.length) return null;
  const p = list[((dayIndex % list.length) + list.length) % list.length];
  return { id: `plek:${p.id}`, dir: 'zelfzorg', minutes: 5, title: p.name, boost: 0.25 };
}

/** Gewoontezaadje: één kleine gewoonte tegelijk, zonder reeksen. */
export interface Habit {
  title: string;
  when: Daypart;
  started: number;
  /** Dagen (YYYY-MM-DD) waarop het lukte. */
  days: string[];
}
/** De laatste n dagen, oudste eerst: lukte het die dag? */
export function habitDays(h: Habit, now: number, n = 14): { day: string; ok: boolean }[] {
  const set = new Set(h.days);
  return Array.from({ length: n }, (_, i) => {
    const day = dayKey(addDays(dayStart(now), i - (n - 1)));
    return { day, ok: set.has(day) };
  });
}
/** Na 10 van de laatste 14 dagen mag er een nieuw zaadje bij. */
export const HABIT_READY = 10;
export function habitCandidate(h: Habit | null, now: number): Candidate | null {
  if (!h || h.days.includes(dayKey(now))) return null;
  return { id: 'gewoonte', dir: 'zelfzorg', minutes: 2, title: h.title, when: [h.when], boost: 0.4 };
}
export function toggleHabitDay(h: Habit, key: string): Habit {
  return { ...h, days: h.days.includes(key) ? h.days.filter((d) => d !== key) : [...h.days, key].sort().slice(-60) };
}

/** Seintje van een vriend: vraag iemand je op een moment een duwtje te geven. */
export interface Nudge {
  id: string;
  who: string;
  what: string;
  /** Wanneer, als "HH:MM" vandaag of morgen; alleen voor de tekst. */
  when: string;
  at: number;
  done?: number;
}
