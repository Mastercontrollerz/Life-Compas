import { describe, expect, it } from 'vitest';
import { busyNow, minutesToNext, normalizeIcalUrl, parseIcs, parseTime, toIcs } from '../src/lib/ical';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const ics = (body: string) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${body}\r\nEND:VCALENDAR\r\n`;

describe('ical', () => {
  it('leest tijden', () => {
    expect(parseTime('20261218T100000')?.t).toBe(at(18, 10));
    expect(parseTime('20261218T090000Z')?.t).toBe(Date.UTC(2026, 11, 18, 9));
    expect(parseTime('20261218')).toEqual({ t: at(18, 0), allDay: true });
    expect(parseTime('rommel')).toBeNull();
  });

  it('leest gewone, hele-dag- en geannuleerde afspraken', () => {
    const text = ics(
      [
        'BEGIN:VEVENT', 'DTSTART;TZID=Europe/Brussels:20261218T100000', 'DTEND;TZID=Europe/Brussels:20261218T113000', 'SUMMARY:Tandarts\\, controle', 'END:VEVENT',
        'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20261219', 'DTEND;VALUE=DATE:20261220', 'SUMMARY:Verjaardag', 'END:VEVENT',
        'BEGIN:VEVENT', 'DTSTART:20261218T140000', 'DURATION:PT45M', 'SUMMARY:Lange titel die over', ' twee regels loopt', 'END:VEVENT',
        'BEGIN:VEVENT', 'DTSTART:20261218T160000', 'DTEND:20261218T170000', 'STATUS:CANCELLED', 'SUMMARY:Weg', 'END:VEVENT'
      ].join('\r\n')
    );
    const ev = parseIcs(text, at(18, 0), at(21, 0));
    expect(ev.map((e) => e.title)).toEqual(['Tandarts, controle', 'Lange titel die overtwee regels loopt', 'Verjaardag']);
    expect(ev[1].end - ev[1].start).toBe(45 * 60_000);
    expect(ev[2].allDay).toBe(true);
  });

  it('rolt herhalingen uit, met uitzonderingen', () => {
    const text = ics(
      [
        'BEGIN:VEVENT', 'DTSTART:20261130T090000', 'DTEND:20261130T170000', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE', 'EXDATE:20261216T090000', 'SUMMARY:Werk', 'END:VEVENT',
        'BEGIN:VEVENT', 'DTSTART:20261201T200000', 'DTEND:20261201T203000', 'RRULE:FREQ=DAILY;COUNT=3', 'SUMMARY:Kort', 'END:VEVENT'
      ].join('\r\n')
    );
    const ev = parseIcs(text, at(14, 0), at(21, 0));
    expect(ev.map((e) => new Date(e.start).getDate())).toEqual([14]);
    const all = parseIcs(text, at(1, 0), at(4, 0));
    expect(all.filter((e) => e.title === 'Kort')).toHaveLength(3);
    expect(all.filter((e) => e.title === 'Werk').map((e) => new Date(e.start).getDate())).toEqual([2]);
  });

  it('weet of je nu bezig bent en wanneer de volgende afspraak is', () => {
    const ev = [
      { start: at(18, 10), end: at(18, 11), title: 'A', allDay: false },
      { start: at(18, 15), end: at(18, 16), title: 'B', allDay: false }
    ];
    expect(busyNow(ev, at(18, 10, 30))?.title).toBe('A');
    expect(busyNow(ev, at(18, 12))).toBeNull();
    expect(minutesToNext(ev, at(18, 14, 20))).toEqual({ minutes: 40, event: ev[1] });
    expect(minutesToNext(ev, at(18, 17))).toBeNull();
  });

  it('webcal en eigen feed', () => {
    expect(normalizeIcalUrl(' webcal://p1-caldav.icloud.com/x ')).toBe('https://p1-caldav.icloud.com/x');
    const out = toIcs([{ id: 'a', title: 'Samen; wandelen', start: Date.UTC(2026, 11, 19, 13), end: Date.UTC(2026, 11, 19, 16) }], 'Kompas');
    expect(out).toContain('DTSTART:20261219T130000Z');
    expect(out).toContain('SUMMARY:Samen\\; wandelen');
    expect(parseIcs(out, Date.UTC(2026, 11, 19), Date.UTC(2026, 11, 20))[0].title).toBe('Samen; wandelen');
  });
});
