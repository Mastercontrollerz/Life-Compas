import { describe, expect, it } from 'vitest';
import { boostCandidate, leaveChecked, LEAVE_RESET_MS, winsBetween } from '../src/lib/modules/small';

describe('kleine modules', () => {
  it('telt afgevinkte en eigen overwinningen van vandaag', () => {
    const wins = winsBetween(
      [
        { dir: 'zelfzorg', sid: 'wandelen', at: 100 },
        { dir: 'werk', sid: 'task:a:b', title: 'Doos halen', at: 200 },
        { dir: 'werk', sid: 'wandelen', at: 5 }
      ],
      [{ id: 'x', text: 'Gebeld', at: 150 }],
      50,
      1000
    );
    expect(wins.map((w) => w.title ?? w.sid)).toEqual(['Doos halen', 'Gebeld', 'wandelen']);
    expect(wins[1].own).toBe(true);
  });

  it('vertrekchecklist begint na 3 uur opnieuw', () => {
    const now = 10 * LEAVE_RESET_MS;
    const set = leaveChecked({ a: now - 1000, b: now - LEAVE_RESET_MS - 1 }, now);
    expect([...set]).toEqual(['a']);
  });

  it('oppepper alleen bij weinig energie of zware dag', () => {
    expect(boostCandidate(['a', 'b'], 'midden', false, 0)).toBeNull();
    expect(boostCandidate(['a', 'b'], 'laag', false, 3)?.title).toBe('b');
    expect(boostCandidate(['a'], undefined, true, 0)?.dir).toBe('zelfzorg');
    expect(boostCandidate([], 'laag', true, 0)).toBeNull();
  });
});
