import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TARGETS,
  levels,
  markDone,
  pick,
  postpone,
  prune,
  weekStart,
  type EngineState
} from '../src/lib/engine';
import { SUGGESTIONS } from '../src/lib/suggestions';

// Donderdag 17 december 2026, 10:00 lokale tijd.
const NOW = new Date(2026, 11, 17, 10, 0).getTime();
const empty = (): EngineState => ({ done: [], postponed: {}, targets: { ...DEFAULT_TARGETS } });
const sug = (id: string) => SUGGESTIONS.find((s) => s.id === id)!;

describe('weekStart', () => {
  it('begint op maandag', () => {
    expect(new Date(weekStart(NOW)).getDay()).toBe(1);
    expect(new Date(weekStart(NOW)).getDate()).toBe(14);
  });
});

describe('levels', () => {
  it('telt alleen deze week', () => {
    const lastWeek = new Date(2026, 11, 10, 10).getTime();
    const s: EngineState = {
      ...empty(),
      done: [
        { dir: 'zelfzorg', at: NOW - 1000 },
        { dir: 'zelfzorg', at: lastWeek },
        { dir: 'werk', at: NOW - 1000 },
        { dir: 'werk', at: NOW - 2000 }
      ]
    };
    expect(levels(s, NOW)).toEqual({ zelfzorg: 1, geliefde: 0, werk: 2, vrienden: 0 });
  });

  it('gaat nooit boven 5 en volgt het weekdoel', () => {
    const done = Array.from({ length: 9 }, (_, i) => ({ dir: 'werk' as const, at: NOW - i }));
    expect(levels({ ...empty(), done }, NOW).werk).toBe(5);
    const s = { ...empty(), targets: { ...DEFAULT_TARGETS, geliefde: 10 }, done: done.slice(0, 4).map((d) => ({ ...d, dir: 'geliefde' as const })) };
    expect(levels(s, NOW).geliefde).toBe(2);
  });
});

describe('pick', () => {
  it('kiest bij gelijke stand eerst zelfzorg', () => {
    expect(pick(empty(), NOW)!.suggestion.dir).toBe('zelfzorg');
  });

  it('kiest de richting die het laagst staat', () => {
    const done = ['zelfzorg', 'zelfzorg', 'zelfzorg', 'geliefde', 'geliefde', 'werk', 'werk'].map((dir, i) => ({ dir: dir as never, at: NOW - i - 1 }));
    const p = pick({ ...empty(), done }, NOW)!;
    expect(p.suggestion.dir).toBe('vrienden');
    expect(p.reason).toEqual({ kind: 'lowest', dir: 'vrienden', level: 0 });
  });

  it('"Iets anders" geeft steeds een andere suggestie, en begint dan opnieuw', () => {
    const seen: string[] = [];
    for (let i = 0; i < 40; i++) {
      const p = pick(empty(), NOW, { skip: seen })!;
      if (seen.includes(p.suggestion.id)) break;
      seen.push(p.suggestion.id);
    }
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen.length).toBeGreaterThan(5);
  });

  it('slaat uitgestelde suggesties over', () => {
    let s = empty();
    const first = pick(s, NOW)!.suggestion;
    s = postpone(s, first, NOW);
    expect(pick(s, NOW)!.suggestion.id).not.toBe(first.id);
    expect(pick(s, NOW + 3 * 60 * 60 * 1000)!.suggestion.id).toBe(first.id);
  });

  it('houdt rekening met het dagdeel', () => {
    const evening = new Date(2026, 11, 17, 21, 0).getTime();
    const ids = new Set<string>();
    const seen: string[] = [];
    for (let i = 0; i < 30; i++) {
      const p = pick(empty(), evening, { skip: seen })!;
      ids.add(p.suggestion.id);
      seen.push(p.suggestion.id);
    }
    expect(ids.has('wandelen')).toBe(false);
  });

  it('kan beperken tot één richting', () => {
    const p = pick(empty(), NOW, { dir: 'geliefde' })!;
    expect(p.suggestion.dir).toBe('geliefde');
    expect(p.reason.kind).toBe('chosen');
  });

  it('stelt niet twee keer op een dag hetzelfde voor als er iets anders is', () => {
    const first = pick(empty(), NOW)!.suggestion;
    const s = markDone(empty(), first, NOW - 1000);
    expect(pick(s, NOW)!.suggestion.id).not.toBe(first.id);
  });

  it('meldt een volle richting', () => {
    const done = Array.from({ length: 5 }, (_, i) => ({ dir: 'geliefde' as const, at: NOW - i - 1 }));
    expect(pick({ ...empty(), done }, NOW, { dir: 'geliefde' })!.reason.kind).toBe('full');
  });
});

describe('prune', () => {
  it('ruimt oude dingen op', () => {
    const old = new Date(2026, 6, 1).getTime();
    const s = prune({ ...empty(), done: [{ dir: 'werk', at: old }, { dir: 'werk', at: NOW }], postponed: { a: NOW - 1, b: NOW + 10 } }, NOW);
    expect(s.done).toHaveLength(1);
    expect(s.postponed).toEqual({ b: NOW + 10 });
  });
});

import { balance, bestWeekday, weekDays, addDays } from '../src/lib/engine';

describe('week', () => {
  it('geeft zeven dagen met wat er gedaan is', () => {
    const ws = weekStart(NOW);
    const s = { ...empty(), done: [{ dir: 'werk' as const, at: NOW }, { dir: 'zelfzorg' as const, at: addDays(ws, 1) + 3600_000 }] };
    const days = weekDays(s, ws);
    expect(days).toHaveLength(7);
    expect(days[1].items).toHaveLength(1);
    expect(days[3].items[0].dir).toBe('werk');
  });

  it('telt een andere week los van deze', () => {
    const lastWeek = addDays(NOW, -7);
    const s = { ...empty(), done: [{ dir: 'werk' as const, at: NOW }, { dir: 'werk' as const, at: lastWeek }] };
    expect(levels(s, lastWeek).werk).toBe(1);
  });

  it('vat de balans samen', () => {
    expect(balance({ zelfzorg: 1, geliefde: 3, werk: 4, vrienden: 2 })).toEqual({ room: ['zelfzorg', 'vrienden'], good: ['werk'] });
  });

  it('vindt de beste dag pas met genoeg gegevens', () => {
    const tue = (w: number) => new Date(2026, 11, 15 - 7 * w, 10).getTime();
    const s1 = { ...empty(), done: [{ dir: 'zelfzorg' as const, at: tue(0) }, { dir: 'zelfzorg' as const, at: tue(1) }] };
    expect(bestWeekday(s1, 'zelfzorg')).toBeNull();
    const s2 = { ...s1, done: [...s1.done, { dir: 'zelfzorg' as const, at: NOW }] };
    expect(bestWeekday(s2, 'zelfzorg')).toBe(1);
    const thu = (h: number) => new Date(2026, 11, 17, h).getTime();
    const s3 = { ...empty(), done: [8, 9, 10].map((h) => ({ dir: 'werk' as const, at: thu(h) })) };
    expect(bestWeekday(s3, 'werk')).toBeNull();
  });
});
