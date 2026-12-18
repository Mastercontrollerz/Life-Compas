// Agenda's verversen (elke 15 minuten) en de partner-koppeling bijwerken.
import { addDays, dayStart } from './engine';
import { app, setCalEvents, setPairView, setPartner } from './store.svelte';
import { fetchCalendar, getPair } from './sync';

const CAL_EVERY = 15 * 60 * 1000;
let busy = false;

export async function refreshCalendars(force = false) {
  if (busy || !app.cals.length) return;
  if (!force && app.calFetched && Date.now() - app.calFetched < CAL_EVERY) return;
  busy = true;
  const from = dayStart(Date.now());
  const to = addDays(from, 14);
  const all = [];
  const errors: string[] = [];
  for (const c of app.cals) {
    try {
      all.push(...(await fetchCalendar(c.url, from, to)));
    } catch (e) {
      errors.push(`${c.name}: ${(e as Error).message}`);
    }
  }
  // Bij een fout houden we de oude afspraken, zodat Kompas niet ineens denkt dat je vrij bent.
  setCalEvents(errors.length && !all.length ? app.calEvents : all.sort((a, b) => a.start - b.start), errors.join(' · ') || undefined);
  busy = false;
}

export async function refreshPartner() {
  if (!app.partner) return;
  try {
    setPairView(await getPair(app.partner));
  } catch (e) {
    // Geen toegang meer (ontkoppeld door de ander of server weg): koppeling loslaten.
    if ((e as Error).message === 'geen toegang') setPartner(null);
  }
}
