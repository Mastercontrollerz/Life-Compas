// Meldingen zonder pushserver: Kompas kijkt elke 15 seconden of er iets is om te melden.
// Dat werkt zolang de app open staat of nog op de achtergrond draait.
import { dueNow, type Med, type MedLog } from './modules/meds';
import type { PairView } from './sync';
import { nextTrip, type Trip } from './trip';

export interface Note {
  key: string;
  kind: 'med' | 'trip30' | 'trip0' | 'guard' | 'partner';
  /** Naam of titel om in de tekst te zetten. */
  name: string;
  time?: number;
  hash: string;
}

export interface NotifyInput {
  meds: Med[];
  medLog: MedLog;
  dayKey: string;
  trips: Trip[];
  guard: { until: number } | null;
  pair: PairView | null;
  on: (module: string) => boolean;
}

const hhmm = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

/** Wat er nu te melden valt. Elke melding heeft een vaste sleutel, zodat ze maar één keer komt. */
export function dueNotes(x: NotifyInput, now: number): Note[] {
  const out: Note[] = [];
  const d = new Date(now);
  const min = d.getHours() * 60 + d.getMinutes();
  if (x.on('medicatie')) {
    for (const dose of dueNow(x.meds, x.medLog, x.dayKey, now)) {
      if (min >= hhmm(dose.time)) out.push({ key: `med:${x.dayKey}:${dose.med.id}:${dose.time}`, kind: 'med', name: dose.med.name, hash: '#medicatie' });
    }
  }
  if (x.on('vertrek')) {
    const n = nextTrip(x.trips, now);
    if (n && n.minutes <= 0) out.push({ key: `trip0:${n.trip.id}`, kind: 'trip0', name: n.trip.title, time: n.trip.arrive, hash: '#vertrek' });
    else if (n && n.minutes <= 30) out.push({ key: `trip30:${n.trip.id}`, kind: 'trip30', name: n.trip.title, time: n.leave, hash: '#vertrek' });
  }
  if (x.on('hyperfocus') && x.guard && now >= x.guard.until && now < x.guard.until + 10 * 60_000) {
    out.push({ key: `guard:${x.guard.until}`, kind: 'guard', name: '', hash: '#hyperfocus' });
  }
  if (x.on('partner') && x.pair) {
    const other = x.pair.members.find((m) => m.id !== x.pair!.me);
    for (const p of x.pair.proposals) {
      if (p.status === 'open' && p.from !== x.pair.me) out.push({ key: `prop:${p.id}`, kind: 'partner', name: other?.name ?? '', time: p.start, hash: '#partner' });
    }
  }
  return out;
}

const SEEN = 'kompas.notified';

function seen(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export const canNotify = () => typeof Notification !== 'undefined';

export async function askPermission(): Promise<boolean> {
  if (!canNotify()) return false;
  if (Notification.permission === 'granted') return true;
  return (await Notification.requestPermission()) === 'granted';
}

/** Nieuwe meldingen tonen. text() maakt er titel en tekst van in de gekozen taal. */
export async function showDue(notes: Note[], text: (n: Note) => { title: string; body: string }, first = false) {
  if (!canNotify() || Notification.permission !== 'granted') return;
  const done = seen();
  const fresh = notes.filter((n) => !done.includes(n.key));
  if (!fresh.length) return;
  localStorage.setItem(SEEN, JSON.stringify([...done, ...fresh.map((n) => n.key)].slice(-200)));
  // Bij de eerste keer aanzetten: wat al openstond niet meteen allemaal melden.
  if (first) return;
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  for (const n of fresh) {
    const { title, body } = text(n);
    const opts: NotificationOptions = { body, tag: n.key, icon: 'icon-192.png', data: { hash: n.hash } };
    if (reg) await reg.showNotification(title, opts);
    else new Notification(title, opts).onclick = () => {
      focus();
      location.hash = n.hash;
    };
  }
}
