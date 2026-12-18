// Mensen (verjaardagen + contactseintje), routines, beloningen, uitstelgrens, zachte herstart en back-up.
import { addDays, dayStart, type Candidate } from '../engine';

// ---- Mensen ----
export interface Person {
  id: string;
  name: string;
  /** Verjaardag als "MM-DD" (jaar maakt niet uit). */
  birthday?: string;
  /** Om de hoeveel dagen je contact wil (0 of leeg = geen seintje). */
  every?: number;
  lastContact?: number;
}
/** Dagen tot de volgende verjaardag (0 = vandaag). */
export function daysToBirthday(p: Person, now: number): number | null {
  if (!p.birthday || !/^\d{2}-\d{2}$/.test(p.birthday)) return null;
  const [m, d] = p.birthday.split('-').map(Number);
  const today = dayStart(now);
  const y = new Date(now).getFullYear();
  let next = new Date(y, m - 1, d).getTime();
  if (next < today) next = new Date(y + 1, m - 1, d).getTime();
  return Math.round((next - today) / 86_400_000);
}
export function contactDue(p: Person, now: number): number | null {
  if (!p.every) return null;
  if (!p.lastContact) return 0;
  return Math.round((dayStart(now) - dayStart(p.lastContact)) / 86_400_000) - p.every;
}
/** Wat Kompas over mensen voorstelt: verjaardag vandaag > verjaardag binnen 7 dagen > contact te lang geleden. */
export function peopleCandidates(people: Person[], now: number): Candidate[] {
  const out: Candidate[] = [];
  for (const p of people) {
    const b = daysToBirthday(p, now);
    if (b === 0) out.push({ id: `jarig:${p.id}`, dir: 'vrienden', minutes: 5, title: p.name, boost: 1 });
    else if (b !== null && b <= 7) out.push({ id: `bijna-jarig:${p.id}`, dir: 'vrienden', minutes: 10, title: p.name, boost: 0.2, key: `bijna-jarig:${p.id}` });
    const c = contactDue(p, now);
    if (c !== null && c >= 0) out.push({ id: `contact:${p.id}`, dir: 'vrienden', minutes: 5, title: p.name });
  }
  return out;
}

// ---- Routines ----
export interface Routine {
  id: string;
  title: string;
  steps: string[];
  /** Per dag (YYYY-MM-DD) welke stappen af zijn (indexen). */
  done: Record<string, number[]>;
}

// ---- Uitstelgrens ----
export const POSTPONE_LIMIT = 3;

// ---- Zachte herstart ----
/** Na zoveel dagen weg begroet Kompas je zacht, zonder inhaalwerk. */
export const AWAY_DAYS = 3;
export function daysAway(lastSeen: number | undefined, now: number): number {
  if (!lastSeen) return 0;
  return Math.round((dayStart(now) - dayStart(lastSeen)) / 86_400_000);
}

// ---- Back-up ----
export const BACKUP_MARK = 'kompas-backup';
export interface Backup {
  kind: typeof BACKUP_MARK;
  version: string;
  at: number;
  data: Record<string, unknown>;
}
export function makeBackup(data: object, version: string, now: number): Backup {
  return { kind: BACKUP_MARK, version, at: now, data: JSON.parse(JSON.stringify(data)) };
}
/** Leest een back-up; geeft null als het geen geldige Kompas-back-up is. */
export function readBackup(text: string): Backup | null {
  try {
    const b = JSON.parse(text) as Partial<Backup>;
    if (b?.kind !== BACKUP_MARK || typeof b.data !== 'object' || !b.data || Array.isArray(b.data)) return null;
    if ((b.data as { v?: unknown }).v !== 1) return null;
    return b as Backup;
  } catch {
    return null;
  }
}
export const backupName = (now: number) => {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `kompas-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
};
export { addDays };
