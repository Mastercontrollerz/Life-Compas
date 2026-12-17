import { describe, expect, it } from 'vitest';
import { DEFAULT_TARGETS, pick, type EngineState } from '../src/lib/engine';
import { average, duration, lastNights, shortOnSleep, upsert } from '../src/lib/modules/sleep';
import { dosesToday, dueNow, medCandidates, toggleDose } from '../src/lib/modules/meds';
import { byDay } from '../src/lib/modules/journal';

const NOW = new Date(2026, 11, 17, 8, 15).getTime();
const empty = (): EngineState => ({ done: [], postponed: {}, targets: { ...DEFAULT_TARGETS } });

describe('slaap', () => {
  it('rekent over middernacht', () => {
    expect(duration({ bed: '23:30', wake: '07:00' })).toBe(450);
    expect(duration({ bed: '01:00', wake: '08:00' })).toBe(420);
  });
  it('geeft de laatste 7 nachten en het gemiddelde', () => {
    const e = upsert(upsert([], { date: '2026-12-17', bed: '23:00', wake: '07:00' }), { date: '2026-12-16', bed: '00:00', wake: '06:00' });
    const n = lastNights(e, NOW);
    expect(n).toHaveLength(7);
    expect(n[6].date).toBe('2026-12-17');
    expect(average(e, NOW)).toBe(420);
  });
  it('merkt het als je te weinig slaapt', () => {
    const short = ['2026-12-15', '2026-12-16', '2026-12-17'].map((date) => ({ date, bed: '01:00', wake: '07:00' }));
    expect(shortOnSleep(short, NOW)).toBe(true);
    const fine = short.map((x) => ({ ...x, bed: '23:00' }));
    expect(shortOnSleep(fine, NOW)).toBe(false);
  });
});

describe('medicatie', () => {
  const meds = [
    { id: 'a', name: 'Vitamine D', times: ['08:00'] },
    { id: 'b', name: 'Methylfenidaat', times: ['08:00', '13:00'] }
  ];
  it('zet de innames van vandaag op volgorde', () => {
    expect(dosesToday(meds, {}, '2026-12-17').map((x) => x.time)).toEqual(['08:00', '08:00', '13:00']);
  });
  it('herinnert alleen rond het tijdstip en niet na afvinken', () => {
    expect(dueNow(meds, {}, '2026-12-17', NOW)).toHaveLength(2);
    const log = toggleDose({}, '2026-12-17', 'a', '08:00');
    expect(dueNow(meds, log, '2026-12-17', NOW)).toHaveLength(1);
    expect(dueNow(meds, {}, '2026-12-17', new Date(2026, 11, 17, 11, 0).getTime())).toHaveLength(0);
    expect(toggleDose(log, '2026-12-17', 'a', '08:00')['2026-12-17']).toEqual([]);
  });
  it('gaat voor in Wat nu?', () => {
    const p = pick(empty(), NOW, {}, medCandidates(meds, {}, '2026-12-17', NOW))!;
    expect(p.suggestion.medTime).toBe('08:00');
  });
});

describe('dagboek', () => {
  it('groepeert per dag, nieuwste eerst', () => {
    const d = (ts: number) => new Date(ts).toISOString().slice(0, 10);
    const g = byDay(
      [
        { id: '1', at: Date.UTC(2026, 11, 16, 10), text: 'a' },
        { id: '2', at: Date.UTC(2026, 11, 17, 9), text: 'b' },
        { id: '3', at: Date.UTC(2026, 11, 17, 20), text: 'c' }
      ],
      d
    );
    expect(g.map((x) => x.day)).toEqual(['2026-12-17', '2026-12-16']);
    expect(g[0].items.map((x) => x.id)).toEqual(['3', '2']);
  });
});
