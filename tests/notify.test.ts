import { describe, expect, it } from 'vitest';
import { dueNotes, type NotifyInput } from '../src/lib/notify';

const base = (now: number): NotifyInput => ({
  meds: [{ id: 'm1', name: 'Vitamine D', times: ['08:00'] }],
  medLog: {},
  dayKey: '2026-12-18',
  trips: [{ id: 't1', title: 'Kapper', to: { label: 'X', lat: 0, lon: 0 }, arrive: now + 40 * 60_000, drive: 8, buffer: 10 }],
  guard: { until: now - 60_000 },
  pair: { pairId: 'p', me: 'a', code: null, members: [{ id: 'a', name: 'Sam' }, { id: 'b', name: 'Robin' }], items: [], proposals: [
    { id: 'x', from: 'b', what: 'Wandelen', start: now, end: now, status: 'open', at: now },
    { id: 'y', from: 'a', what: 'Film', start: now, end: now, status: 'open', at: now }
  ] },
  on: () => true
});

describe('meldingen', () => {
  it('meldt medicatie pas op het uur zelf', () => {
    const before = new Date(2026, 11, 18, 7, 45).getTime();
    expect(dueNotes(base(before), before).some((n) => n.kind === 'med')).toBe(false);
    const at = new Date(2026, 11, 18, 8, 1).getTime();
    expect(dueNotes(base(at), at).find((n) => n.kind === 'med')?.key).toBe('med:2026-12-18:m1:08:00');
  });
  it('meldt vertrek, hyperfocus en alleen voorstellen van de ander', () => {
    const now = new Date(2026, 11, 18, 12, 0).getTime();
    const kinds = dueNotes(base(now), now).map((n) => n.kind + ':' + n.name);
    expect(kinds).toContain('trip30:Kapper');
    expect(kinds).toContain('guard:');
    expect(kinds).toContain('partner:Robin');
    expect(kinds.filter((k) => k.startsWith('partner')).length).toBe(1);
  });
  it('zwijgt over modules die uit staan', () => {
    const now = new Date(2026, 11, 18, 8, 5).getTime();
    expect(dueNotes({ ...base(now), on: () => false }, now)).toEqual([]);
  });
});
