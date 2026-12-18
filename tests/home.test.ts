import { describe, expect, it } from 'vitest';
import { billCandidate, billsSoon, daysUntil, dueChores, findSpots, foodCandidate, missedMeal, monthKey, moveWeek, overdue, pauseUntil, paused } from '../src/lib/modules/home';
import { weekStart } from '../src/lib/engine';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();

describe('eten', () => {
  it('merkt een vergeten lunch op, en alleen een tijdje', () => {
    expect(missedMeal({ meals: ['ontbijt'], water: 0 }, at(17, 14))).toBe('lunch');
    expect(missedMeal({ meals: ['ontbijt', 'lunch'], water: 0 }, at(17, 14))).toBeNull();
    expect(missedMeal(undefined, at(17, 12))).toBe('ontbijt');
    expect(missedMeal(undefined, at(17, 23))).toBeNull();
    expect(foodCandidate(undefined, at(17, 20))?.id).toBe('eten:avondeten');
  });
});

describe('bewegen', () => {
  it('telt minuten per dag', () => {
    const ws = weekStart(at(17, 12));
    const w = moveWeek([{ at: at(14, 9), minutes: 10, what: 'a' }, { at: at(17, 9), minutes: 5, what: 'b' }, { at: at(17, 19), minutes: 2, what: 'c' }], ws);
    expect(w).toEqual([10, 0, 0, 7, 0, 0, 0]);
  });
});

describe('huishouden', () => {
  it('weet wat aan de beurt is', () => {
    const chores = [
      { id: 'a', title: 'Afwas', every: 1, last: at(16, 20) },
      { id: 'b', title: 'Was', every: 4, last: at(10, 9) },
      { id: 'c', title: 'Bed', every: 14, last: at(15, 9) },
      { id: 'd', title: 'Nooit', every: 7 }
    ];
    expect(overdue(chores[1], at(17, 12))).toBe(3);
    expect(dueChores(chores, at(17, 12)).map((c) => c.id)).toEqual(['b', 'a', 'd']);
  });
});

describe('geld', () => {
  it('herinnert aan rekeningen die eraan komen', () => {
    const bills = [
      { id: 'h', title: 'Huur', day: 1, paid: [] as string[] },
      { id: 'e', title: 'Energie', day: 20, paid: [] as string[] },
      { id: 'i', title: 'Internet', day: 19, paid: [monthKey(at(17, 9))] }
    ];
    expect(daysUntil(bills[1], at(17, 9))).toBe(3);
    expect(billsSoon(bills, at(17, 9)).map((b) => b.id)).toEqual(['h', 'e']);
    expect(billCandidate(bills, at(17, 9))?.title).toBe('Huur');
    expect(daysUntil({ id: 'x', title: 'x', day: 31, paid: [] }, new Date(2027, 1, 10).getTime())).toBe(18);
  });
});

describe('waar ligt het en pauze', () => {
  it('zoekt in dingen en plekken', () => {
    const s = [
      { id: '1', thing: 'Paspoort', where: 'Bureau, bovenste la', at: 0 },
      { id: '2', thing: 'Reservesleutel', where: 'Bij de buren', at: 0 }
    ];
    expect(findSpots(s, 'la').map((x) => x.id)).toEqual(['1']);
    expect(findSpots(s, '').map((x) => x.id)).toEqual(['1', '2']);
  });
  it('pauze loopt af', () => {
    const now = at(17, 15);
    expect(paused(pauseUntil('uur', now), now + 30 * 60_000)).toBe(true);
    expect(paused(pauseUntil('uur', now), now + 61 * 60_000)).toBe(false);
    expect(new Date(pauseUntil('morgen', now)).getHours()).toBe(8);
    expect(paused(null, now)).toBe(false);
  });
});
