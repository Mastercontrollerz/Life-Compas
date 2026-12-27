// Agenda's lezen via een (geheime) iCal-link van Google, Apple of Outlook.
// Alleen lezen: je eigen agenda wint altijd van wat Kompas voorstelt.

export interface CalEvent {
  start: number;
  end: number;
  title: string;
  allDay: boolean;
  /** Plaats van de afspraak (LOCATION), als die er is. */
  location?: string;
}

/** Regels die over meerdere lijnen doorlopen (beginnen met spatie) weer samenvoegen. */
function unfold(text: string): string[] {
  return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

const unescape = (s: string) => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();

/** Een iCal-tijd naar een tijdstip. Met Z is het UTC, anders lokale tijd (ook met TZID). */
export function parseTime(value: string): { t: number; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (h === undefined) return { t: new Date(+y, +mo - 1, +d).getTime(), allDay: true };
  const args = [+y, +mo - 1, +d, +h, +mi, +(s ?? 0)] as const;
  return { t: z ? Date.UTC(...args) : new Date(...args).getTime(), allDay: false };
}

interface Raw {
  start?: { t: number; allDay: boolean };
  end?: { t: number; allDay: boolean };
  duration?: number;
  title: string;
  rrule?: Record<string, string>;
  exdates: number[];
  status?: string;
  location?: string;
}

/** ISO-duur zoals PT1H30M of P1D naar milliseconden. */
function parseDuration(v: string): number {
  const m = /^-?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v.trim());
  if (!m) return 0;
  const [, w, d, h, mi, s] = m.map((x) => Number(x ?? 0));
  return ((((w * 7 + d) * 24 + h) * 60 + mi) * 60 + s) * 1000;
}

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** Herhalingen uitrollen binnen [from, to). Ondersteunt DAILY, WEEKLY (BYDAY), MONTHLY en YEARLY. */
function expand(r: Raw, from: number, to: number): number[] {
  const start = r.start!.t;
  if (!r.rrule) return [start];
  const freq = r.rrule.FREQ;
  const interval = Math.max(1, Number(r.rrule.INTERVAL ?? 1));
  const count = r.rrule.COUNT ? Number(r.rrule.COUNT) : Infinity;
  const until = r.rrule.UNTIL ? (parseTime(r.rrule.UNTIL)?.t ?? Infinity) : Infinity;
  const byday = r.rrule.BYDAY ? r.rrule.BYDAY.split(',').map((d) => DAYS.indexOf(d.slice(-2))).filter((d) => d >= 0) : null;
  const out: number[] = [];
  const s = new Date(start);
  let n = 0;
  // Veiligheid: nooit meer dan 3000 stappen.
  for (let i = 0; i < 3000 && n < count; i++) {
    const base = new Date(s);
    if (freq === 'DAILY') base.setDate(s.getDate() + i * interval);
    else if (freq === 'WEEKLY') base.setDate(s.getDate() + i * 7 * interval);
    else if (freq === 'MONTHLY') base.setMonth(s.getMonth() + i * interval);
    else if (freq === 'YEARLY') base.setFullYear(s.getFullYear() + i * interval);
    else return [start];
    let times = [base.getTime()];
    if (freq === 'WEEKLY' && byday?.length) {
      // Alle gekozen dagen in die week (week begint op de dag van DTSTART).
      times = [];
      for (let k = 0; k < 7; k++) {
        const d = new Date(base);
        d.setDate(base.getDate() + k);
        if (byday.includes(d.getDay())) times.push(d.getTime());
      }
    }
    for (const t of times) {
      if (t < start) continue;
      if (t > until || n >= count) return out;
      n++;
      if (t >= to) return out;
      if (!r.exdates.includes(t)) out.push(t);
    }
    if (base.getTime() >= to) break;
  }
  return out.filter((t) => t >= from - 7 * 86_400_000);
}

/** Alle afspraken uit een iCal-bestand die (deels) binnen [from, to) vallen. */
export function parseIcs(text: string, from: number, to: number): CalEvent[] {
  const events: CalEvent[] = [];
  let cur: Raw | null = null;
  for (const line of unfold(text)) {
    if (line === 'BEGIN:VEVENT') cur = { title: '', exdates: [] };
    else if (line === 'END:VEVENT' && cur) {
      if (cur.start && cur.status !== 'CANCELLED') {
        const len = cur.end ? cur.end.t - cur.start.t : cur.duration || (cur.start.allDay ? 86_400_000 : 60 * 60_000);
        for (const s of expand(cur, from, to)) {
          const e = s + Math.max(len, 0);
          if (e > from && s < to) events.push({ start: s, end: e, title: cur.title, allDay: cur.start.allDay, ...(cur.location ? { location: cur.location } : {}) });
        }
      }
      cur = null;
    } else if (cur) {
      const i = line.indexOf(':');
      if (i < 0) continue;
      const name = line.slice(0, i).split(';')[0].toUpperCase();
      const value = line.slice(i + 1);
      if (name === 'DTSTART') cur.start = parseTime(value) ?? undefined;
      else if (name === 'DTEND') cur.end = parseTime(value) ?? undefined;
      else if (name === 'DURATION') cur.duration = parseDuration(value);
      else if (name === 'SUMMARY') cur.title = unescape(value);
      else if (name === 'LOCATION') cur.location = unescape(value) || undefined;
      else if (name === 'STATUS') cur.status = value.trim().toUpperCase();
      else if (name === 'RRULE') cur.rrule = Object.fromEntries(value.split(';').map((p) => p.split('=') as [string, string]));
      else if (name === 'EXDATE') for (const v of value.split(',')) { const p = parseTime(v); if (p) cur.exdates.push(p.t); }
    }
  }
  return events.sort((a, b) => a.start - b.start);
}

/** Loopt er nu een afspraak (geen hele-dag-afspraken)? */
export function busyNow(events: CalEvent[], now: number): CalEvent | null {
  return events.find((e) => !e.allDay && e.start <= now && e.end > now) ?? null;
}

/** Minuten tot de volgende afspraak vandaag, of null. */
export function minutesToNext(events: CalEvent[], now: number): { minutes: number; event: CalEvent } | null {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const next = events.find((e) => !e.allDay && e.start > now && e.start <= end.getTime());
  return next ? { minutes: Math.floor((next.start - now) / 60_000), event: next } : null;
}

/** webcal:// is hetzelfde als https://. */
export function normalizeIcalUrl(url: string): string {
  return url.trim().replace(/^webcals?:\/\//i, 'https://');
}

/** Kompas-afspraken als iCal (voor de eigen agenda-link). */
export function toIcs(items: { id: string; title: string; start: number; end: number }[], name: string): string {
  const fmt = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kompas//NL', `X-WR-CALNAME:${esc(name)}`];
  for (const it of items) {
    lines.push('BEGIN:VEVENT', `UID:${it.id}@kompas`, `DTSTAMP:${fmt(it.start)}`, `DTSTART:${fmt(it.start)}`, `DTEND:${fmt(it.end)}`, `SUMMARY:${esc(it.title)}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
