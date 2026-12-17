// Module Medicatie: je eigen lijst en tijden, afvinken wat je hebt ingenomen.
// Kompas geeft geen medisch advies; het herinnert alleen aan wat jij zelf invult.
import type { Candidate } from '../engine';

export interface Med {
  id: string;
  name: string;
  /** Tijden als "HH:MM". */
  times: string[];
  note?: string;
}

/** Per dag (YYYY-MM-DD): welke innames zijn gedaan, als "medId@HH:MM". */
export type MedLog = Record<string, string[]>;

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const doseKey = (medId: string, time: string) => `${medId}@${time}`;

export interface Dose {
  med: Med;
  time: string;
  taken: boolean;
}

/** Alle innames van vandaag, op tijd gesorteerd. */
export function dosesToday(meds: Med[], log: MedLog, key: string): Dose[] {
  const done = new Set(log[key] ?? []);
  return meds
    .flatMap((med) => med.times.map((time) => ({ med, time, taken: done.has(doseKey(med.id, time)) })))
    .sort((a, b) => toMin(a.time) - toMin(b.time));
}

/** Innames die nu aan de beurt zijn: vanaf een half uur ervoor tot twee uur erna, nog niet ingenomen. */
export function dueNow(meds: Med[], log: MedLog, key: string, now: number): Dose[] {
  const d = new Date(now);
  const min = d.getHours() * 60 + d.getMinutes();
  return dosesToday(meds, log, key).filter((x) => !x.taken && min >= toMin(x.time) - 30 && min <= toMin(x.time) + 120);
}

/** Herinneringen voor "Wat nu?". Die gaan voor alles, want ze hangen aan een tijd. */
export function medCandidates(meds: Med[], log: MedLog, key: string, now: number): Candidate[] {
  return dueNow(meds, log, key, now).map((x) => ({
    id: `med:${doseKey(x.med.id, x.time)}`,
    dir: 'zelfzorg',
    minutes: 1,
    title: x.med.name,
    medTime: x.time
  }));
}

export function toggleDose(log: MedLog, key: string, medId: string, time: string): MedLog {
  const k = doseKey(medId, time);
  const day = log[key] ?? [];
  return { ...log, [key]: day.includes(k) ? day.filter((x) => x !== k) : [...day, k] };
}
