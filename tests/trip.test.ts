import { describe, expect, it } from 'vitest';
import { driveMinutes, geocode, leaveAt, nextTrip, pruneTrips, realisticMinutes, shortLabel, wazeLink, type Trip } from '../src/lib/trip';
import { parseIcs } from '../src/lib/ical';

const place = { label: 'X', lat: 51.05, lon: 3.72 };
const trip = (id: string, arrive: number, drive = 20, buffer = 10): Trip => ({ id, title: id, to: place, arrive, drive, buffer });

describe('vertrekseintje', () => {
  it('rekent een marge bovenop de OSM-rijtijd', () => {
    expect(realisticMinutes(20)).toBe(24);
    expect(realisticMinutes(5)).toBe(7);
    const t0 = new Date(2026, 11, 18, 14, 0).getTime();
    expect(leaveAt(trip('a', t0))).toBe(t0 - 34 * 60_000);
  });
  it('kiest de eerstvolgende rit en ruimt oude op', () => {
    const now = new Date(2026, 11, 18, 12, 0).getTime();
    const list = [trip('later', now + 5 * 3_600_000), trip('soon', now + 50 * 60_000), trip('gone', now - 2 * 3_600_000)];
    const n = nextTrip(list, now)!;
    expect(n.trip.id).toBe('soon');
    expect(n.minutes).toBe(16);
    expect(pruneTrips(list, now).map((x) => x.id)).toEqual(['later', 'soon']);
    // Te laat (meer dan 15 min na vertrektijd): niet meer tonen.
    expect(nextTrip([trip('late', now + 5 * 60_000)], now)).toBeNull();
  });
  it('maakt een Waze-link en een kort label', () => {
    expect(wazeLink(place)).toBe('https://waze.com/ul?ll=51.050000,3.720000&navigate=yes');
    expect(shortLabel('Kerkstraat 1, Gent, Oost-Vlaanderen, Vlaanderen, 9000, België')).toBe('Kerkstraat 1, Gent, Oost-Vlaanderen');
  });
  it('zoekt adressen en routes via OSM', async () => {
    const calls: string[] = [];
    const fake = (async (url: string) => {
      calls.push(url);
      if (url.includes('nominatim')) return new Response(JSON.stringify([{ lat: '51.1', lon: '3.7', display_name: 'A, B, C, D' }]));
      return new Response(JSON.stringify({ code: 'Ok', routes: [{ duration: 1260 }] }));
    }) as typeof fetch;
    const p = await geocode('Kerkstraat 1 Gent', 'nl', fake);
    expect(p).toEqual({ label: 'A, B, C', lat: 51.1, lon: 3.7 });
    expect(await driveMinutes(place, p!, fake)).toBe(21);
    expect(calls[0]).toContain('q=Kerkstraat%201%20Gent');
    expect(calls[1]).toContain('/driving/3.72,51.05;3.7,51.1');
    const none = (async () => new Response('[]')) as unknown as typeof fetch;
    expect(await geocode('nergens', 'nl', none)).toBeNull();
  });
  it('leest de plaats van een afspraak', () => {
    const ics = 'BEGIN:VEVENT\r\nDTSTART:20261218T130000Z\r\nDTEND:20261218T140000Z\r\nSUMMARY:Tandarts\r\nLOCATION:Kerkstraat 1\\, Gent\r\nEND:VEVENT';
    const [e] = parseIcs(ics, Date.UTC(2026, 11, 18), Date.UTC(2026, 11, 19));
    expect(e.location).toBe('Kerkstraat 1, Gent');
  });
});
