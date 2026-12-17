import { describe, expect, it } from 'vitest';
import { atWork, dayKey, DEFAULT_TARGETS, pick, postpone, postponedToday, reschedule, type EngineState } from '../src/lib/engine';
import { SUGGESTIONS } from '../src/lib/suggestions';

const NOW = new Date(2026, 11, 17, 10, 0).getTime();
const empty = (): EngineState => ({ done: [], postponed: {}, targets: { ...DEFAULT_TARGETS } });

function all(opts = {}) {
  const seen: string[] = [];
  for (let i = 0; i < 40; i++) {
    const p = pick(empty(), NOW, { ...opts, skip: seen });
    if (!p || seen.includes(p.suggestion.id)) break;
    seen.push(p.suggestion.id);
  }
  return seen.map((id) => SUGGESTIONS.find((s) => s.id === id)!);
}

describe('energie en slechte dag', () => {
  it('bij weinig energie alleen korte dingen', () => {
    expect(all({ energy: 'laag' }).every((s) => s.minutes <= 10)).toBe(true);
    expect(all({ energy: 'hoog' }).some((s) => s.minutes > 10)).toBe(true);
  });
  it('op een slechte dag alleen heel kleine dingen, zelfzorg eerst', () => {
    const list = all({ rough: true });
    expect(list.every((s) => s.minutes <= 5)).toBe(true);
    expect(list[0].dir).toBe('zelfzorg');
  });
});

describe('avond-check-in', () => {
  it('vindt wat vandaag is uitgesteld', () => {
    let s = postpone(empty(), SUGGESTIONS[0], NOW);
    s = { ...s, postponed: { ...s.postponed, oud: NOW - 86400_000 } };
    expect(postponedToday(s, NOW + 3600_000)).toEqual([SUGGESTIONS[0].id]);
  });
  it('schuift naar morgen, deze week of laat het een week los', () => {
    const tomorrow8 = new Date(2026, 11, 18, 8).getTime();
    expect(reschedule(empty(), 'x', 'morgen', NOW).postponed.x).toBe(tomorrow8);
    expect(reschedule(empty(), 'x', 'week', NOW).postponed.x).toBe(new Date(2026, 11, 20, 8).getTime());
    expect(reschedule(empty(), 'x', 'laat', NOW).postponed.x).toBe(new Date(2026, 11, 24).getTime());
  });
  it('maakt een datumsleutel in lokale tijd', () => {
    expect(dayKey(NOW)).toBe('2026-12-17');
  });
});

describe('werktijden', () => {
  const work = { days: [0, 1, 2, 3, 4], from: 9 * 60, to: 17 * 60 };
  it('weet wanneer je werkt', () => {
    expect(atWork(work, NOW)).toBe(true);
    expect(atWork(work, new Date(2026, 11, 17, 18).getTime())).toBe(false);
    expect(atWork(work, new Date(2026, 11, 19, 10).getTime())).toBe(false);
    expect(atWork(null, NOW)).toBe(false);
  });
});
