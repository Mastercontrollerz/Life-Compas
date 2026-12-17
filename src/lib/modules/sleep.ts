// Module Slaap: bijhouden hoe laat je naar bed gaat en opstaat.
import { addDays, dayKey, dayStart } from '../engine';

export interface SleepEntry {
  /** De dag waarop je wakker werd (YYYY-MM-DD). */
  date: string;
  /** Naar bed en opgestaan, als "HH:MM". */
  bed: string;
  wake: string;
  /** Hoe goed sliep je, 1 tot 5. */
  quality?: number;
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Slaapduur in minuten. Over middernacht heen telt ook. */
export function duration(e: Pick<SleepEntry, 'bed' | 'wake'>): number {
  const d = toMin(e.wake) - toMin(e.bed);
  return d <= 0 ? d + 24 * 60 : d;
}

export const hoursLabel = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

/** De laatste 7 nachten (oudste eerst), met null waar niets is ingevuld. */
export function lastNights(entries: SleepEntry[], now: number): { date: string; entry: SleepEntry | null }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = dayKey(addDays(dayStart(now), i - 6));
    return { date, entry: entries.find((e) => e.date === date) ?? null };
  });
}

/** Gemiddelde slaap (minuten) over de ingevulde nachten van de laatste week. */
export function average(entries: SleepEntry[], now: number): number | null {
  const filled = lastNights(entries, now).filter((n) => n.entry).map((n) => duration(n.entry!));
  if (!filled.length) return null;
  return Math.round(filled.reduce((a, b) => a + b, 0) / filled.length);
}

export const GOAL = 8 * 60;
export const LOW = 7 * 60;

/** Weinig geslapen: de laatste drie ingevulde nachten gemiddeld onder 7 uur. */
export function shortOnSleep(entries: SleepEntry[], now: number): boolean {
  const recent = lastNights(entries, now)
    .filter((n) => n.entry)
    .slice(-3)
    .map((n) => duration(n.entry!));
  if (recent.length < 2) return false;
  return recent.reduce((a, b) => a + b, 0) / recent.length < LOW;
}

export function upsert(entries: SleepEntry[], e: SleepEntry): SleepEntry[] {
  return [...entries.filter((x) => x.date !== e.date), e].sort((a, b) => a.date.localeCompare(b.date)).slice(-60);
}
