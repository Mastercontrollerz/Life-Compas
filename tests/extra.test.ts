import { describe, expect, it } from 'vitest';
import { dayKey, maxMinutes, pick } from '../src/lib/engine';
import { type Habit, habitCandidate, habitDays, placeCandidate, togetherCandidate, toggleHabitDay, waitMinutes } from '../src/lib/modules/extra';

const now = new Date(2026, 11, 17, 14, 0).getTime();

describe('wachtkamer', () => {
  it('rekent minuten tot de afspraak min marge', () => {
    expect(waitMinutes({ until: now + 30 * 60_000 }, now)).toBe(25);
    expect(waitMinutes({ until: now - 1 }, now)).toBeNull();
    expect(waitMinutes(null, now)).toBeNull();
  });
  it('pick houdt zich aan de limiet', () => {
    expect(maxMinutes({ limit: 7 })).toBe(7);
    expect(maxMinutes({ rough: true, limit: 20 })).toBe(5);
    const p = pick({ done: [], postponed: {}, targets: { zelfzorg: 5, geliefde: 5, werk: 5, vrienden: 5 } }, now, { limit: 3 });
    expect(p!.suggestion.minutes).toBeLessThanOrEqual(3);
  });
});

describe('samen, plekjes, gewoonte', () => {
  it('samen: langst geleden eerst, niet twee keer per dag', () => {
    const c = togetherCandidate(
      [
        { id: 'a', text: 'Koken', minutes: 30, lastDone: now - 2 * 86_400_000 },
        { id: 'b', text: 'Wandelen', minutes: 20 },
        { id: 'c', text: 'Film', minutes: 90, lastDone: now - 1000 }
      ],
      now
    );
    expect(c?.title).toBe('Wandelen');
    expect(c?.dir).toBe('geliefde');
    expect(togetherCandidate([{ id: 'c', text: 'Film', minutes: 90, lastDone: now - 1000 }], now)).toBeNull();
  });
  it('plekje alleen op rustige-modus-dagen', () => {
    expect(placeCandidate([{ id: 'p', name: 'Bankje' }], false, 0)).toBeNull();
    expect(placeCandidate([{ id: 'p', name: 'Bankje' }], true, 3)?.title).toBe('Bankje');
  });
  it('gewoonte: afvinken en 14 dagen tonen', () => {
    let h: Habit = { title: 'Water', when: 'ochtend', started: now, days: [] };
    expect(habitCandidate(h, now)?.minutes).toBe(2);
    h = toggleHabitDay(h, dayKey(now));
    expect(habitCandidate(h, now)).toBeNull();
    const d = habitDays(h, now);
    expect(d).toHaveLength(14);
    expect(d[13]).toEqual({ day: dayKey(now), ok: true });
    expect(toggleHabitDay(h, dayKey(now)).days).toEqual([]);
  });
});
