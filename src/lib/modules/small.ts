// Kleine modules: gedachten-wachtrij, kleine overwinningen, oppepperlijst en vertrekchecklist.
import type { Candidate, DoneItem, Energy } from '../engine';
import type { Lang } from '../i18n';

export interface Note {
  id: string;
  text: string;
  at: number;
}

/** Een eigen lijst met dingen van ongeveer 5 minuten die energie geven. */
export const DEFAULT_BOOSTS: Record<Lang, string[]> = {
  nl: ['Eén liedje luid meezingen', 'Even naar buiten, frisse lucht', 'Een kop thee zetten', 'Gezicht wassen met koud water', 'Een foto bekijken waar je blij van wordt'],
  en: ['Sing along loudly to one song', 'Step outside for fresh air', 'Make a cup of tea', 'Splash cold water on your face', 'Look at a photo that makes you happy']
};

export const DEFAULT_LEAVE: Record<Lang, string[]> = {
  nl: ['Sleutels', 'Portefeuille', 'Gsm', 'Medicatie'],
  en: ['Keys', 'Wallet', 'Phone', 'Medication']
};

/** Na 3 uur begint de vertrekchecklist weer leeg. */
export const LEAVE_RESET_MS = 3 * 60 * 60 * 1000;

export function leaveChecked(checked: Record<string, number>, now: number): Set<string> {
  return new Set(Object.entries(checked).filter(([, at]) => now - at < LEAVE_RESET_MS).map(([k]) => k));
}

export interface Win {
  at: number;
  /** Eigen tekst, of een titel uit wat je afvinkte. */
  title?: string;
  /** Id van een vaste suggestie (de tekst komt dan uit de vertalingen). */
  sid?: string;
  own?: boolean;
  id?: string;
}

/** Alles wat je tussen from en to deed: afgevinkte dingen plus eigen overwinningen, nieuwste eerst. */
export function winsBetween(done: DoneItem[], own: Note[], from: number, to: number): Win[] {
  const a: Win[] = done
    .filter((x) => x.at >= from && x.at < to)
    .map((x) => (x.title ? { at: x.at, title: x.title } : { at: x.at, sid: x.sid }));
  const b: Win[] = own.filter((x) => x.at >= from && x.at < to).map((x) => ({ at: x.at, title: x.text, own: true, id: x.id }));
  return [...a, ...b].sort((x, y) => y.at - x.at);
}

/** Bij weinig energie of een zware dag: één oppepper uit je lijst, elke dag een andere. */
export function boostCandidate(list: string[], energy: Energy | undefined, rough: boolean, dayIndex: number): Candidate | null {
  if (!list.length || (!rough && energy !== 'laag')) return null;
  const i = ((dayIndex % list.length) + list.length) % list.length;
  return { id: `oppepper:${i}`, dir: 'zelfzorg', minutes: 5, title: list[i], boost: 0.3 };
}

/** Prikkelmeter: 1 = rustig ... 5 = te vol. "Te vol" geldt 2 uur. */
export interface Senses {
  level: number;
  at: number;
}
export const SENSES_MS = 2 * 60 * 60 * 1000;
export function overloaded(s: Senses | null, now: number): boolean {
  return !!s && s.level >= 5 && now - s.at < SENSES_MS;
}
