// Eten, bewegen, huishouden, geld, waar ligt het, hyperfocus-wacht en pauze.
import { addDays, dayKey, dayStart, type Candidate } from '../engine';
import type { Lang } from '../i18n';

// ---- Eten ----
export type Meal = 'ontbijt' | 'lunch' | 'avondeten' | 'tussendoor';
export const MEALS: Meal[] = ['ontbijt', 'lunch', 'avondeten', 'tussendoor'];
export interface FoodDay {
  meals: Meal[];
  water: number;
}
/** Na dit uur zonder die maaltijd stelt Kompas "even iets eten" voor. */
const MEAL_LATE: Partial<Record<Meal, number>> = { ontbijt: 10.5, lunch: 13.5, avondeten: 19.5 };
export function missedMeal(day: FoodDay | undefined, now: number): Meal | null {
  const d = new Date(now);
  const h = d.getHours() + d.getMinutes() / 60;
  const had = new Set(day?.meals ?? []);
  // De laatste maaltijd die al voorbij had moeten zijn.
  const late = (['avondeten', 'lunch', 'ontbijt'] as Meal[]).find((m) => h >= MEAL_LATE[m]! && h < MEAL_LATE[m]! + 3);
  return late && !had.has(late) ? late : null;
}
export function foodCandidate(day: FoodDay | undefined, now: number): Candidate | null {
  const m = missedMeal(day, now);
  return m ? { id: `eten:${m}`, dir: 'zelfzorg', minutes: 10, boost: 0.6 } : null;
}
export const EASY_FOOD: Record<Lang, string[]> = {
  nl: ['Boterham met kaas en een stuk fruit', 'Yoghurt met muesli', 'Soep uit een pak of blik', 'Omelet met wat groenten', 'Pasta met pesto', 'Wrap met hummus en sla'],
  en: ['Sandwich with cheese and a piece of fruit', 'Yoghurt with muesli', 'Soup from a carton or tin', 'Omelette with some vegetables', 'Pasta with pesto', 'Wrap with hummus and lettuce']
};

// ---- Bewegen ----
export interface Move {
  at: number;
  minutes: number;
  what: string;
}
export const MOVES: Record<Lang, { what: string; minutes: number }[]> = {
  nl: [
    { what: 'Trap op en af', minutes: 2 },
    { what: 'Dansen op één liedje', minutes: 4 },
    { what: 'Rekken en strekken', minutes: 5 },
    { what: 'Rondje om het blok', minutes: 10 },
    { what: 'Fietsen of stevig wandelen', minutes: 20 }
  ],
  en: [
    { what: 'Up and down the stairs', minutes: 2 },
    { what: 'Dance to one song', minutes: 4 },
    { what: 'Stretch', minutes: 5 },
    { what: 'Walk around the block', minutes: 10 },
    { what: 'Cycle or brisk walk', minutes: 20 }
  ]
};
/** Minuten per dag van de week (ma..zo) die begint op weekStart. */
export function moveWeek(moves: Move[], from: number): number[] {
  return Array.from({ length: 7 }, (_, i) => {
    const a = addDays(from, i);
    const b = addDays(from, i + 1);
    return moves.filter((m) => m.at >= a && m.at < b).reduce((s, m) => s + m.minutes, 0);
  });
}

// ---- Huishouden ----
export interface Chore {
  id: string;
  title: string;
  /** Om de hoeveel dagen. */
  every: number;
  last?: number;
}
export const DEFAULT_CHORES: Record<Lang, [string, number][]> = {
  nl: [['Afwas', 1], ['Vuilnis buiten zetten', 7], ['Was draaien', 4], ['Stofzuigen', 7], ['Badkamer poetsen', 7], ['Bed verschonen', 14]],
  en: [['Dishes', 1], ['Take out the bins', 7], ['Do the laundry', 4], ['Vacuum', 7], ['Clean the bathroom', 7], ['Change the bed', 14]]
};
/** Dagen te laat (0 = vandaag aan de beurt, negatief = nog niet). Nooit gedaan = aan de beurt. */
export function overdue(c: Chore, now: number): number {
  if (!c.last) return 0;
  return Math.round((dayStart(now) - dayStart(c.last)) / 86_400_000) - c.every;
}
export function dueChores(chores: Chore[], now: number): Chore[] {
  return chores.filter((c) => overdue(c, now) >= 0).sort((a, b) => overdue(b, now) - overdue(a, now));
}
export function choreCandidate(chores: Chore[], now: number): Candidate | null {
  const c = dueChores(chores, now)[0];
  return c ? { id: `klus:${c.id}`, dir: 'werk', minutes: 15, title: c.title, when: ['ochtend', 'middag', 'avond'] } : null;
}

// ---- Geld ----
export interface Bill {
  id: string;
  title: string;
  /** Dag van de maand waarop het betaald moet zijn. */
  day: number;
  amount?: number;
  /** Maanden (YYYY-MM) waarin het betaald is. */
  paid: string[];
}
export const monthKey = (now: number) => dayKey(now).slice(0, 7);
/** Dagen tot de vervaldag deze maand (negatief = te laat). */
export function daysUntil(b: Bill, now: number): number {
  const d = new Date(now);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const due = new Date(d.getFullYear(), d.getMonth(), Math.min(b.day, last)).getTime();
  return Math.round((due - dayStart(now)) / 86_400_000);
}
export function billsSoon(bills: Bill[], now: number, within = 5): Bill[] {
  const m = monthKey(now);
  return bills.filter((b) => !b.paid.includes(m) && daysUntil(b, now) <= within).sort((a, b) => daysUntil(a, now) - daysUntil(b, now));
}
export function billCandidate(bills: Bill[], now: number): Candidate | null {
  const b = billsSoon(bills, now, 3)[0];
  return b ? { id: `rekening:${b.id}`, dir: 'werk', minutes: 5, title: b.title, boost: 0.5 } : null;
}

// ---- Waar ligt het? ----
export interface Spot {
  id: string;
  thing: string;
  where: string;
  at: number;
}
export function findSpots(spots: Spot[], q: string): Spot[] {
  const s = q.trim().toLowerCase();
  const list = s ? spots.filter((x) => `${x.thing} ${x.where}`.toLowerCase().includes(s)) : spots;
  return [...list].sort((a, b) => a.thing.localeCompare(b.thing));
}

// ---- Pauze ----
export function paused(until: number | null, now: number): boolean {
  return !!until && until > now;
}
/** Einde van een pauze: 1 uur, rest van de dag, tot morgen 8:00 of een week. */
export function pauseUntil(kind: 'uur' | 'dag' | 'morgen' | 'week', now: number): number {
  if (kind === 'uur') return now + 60 * 60_000;
  if (kind === 'dag') return addDays(dayStart(now), 1);
  if (kind === 'morgen') return addDays(dayStart(now), 1) + 8 * 60 * 60_000;
  return addDays(dayStart(now), 7);
}
