// Meldingen aan de app koppelen: de gegevens uit de store en de teksten in de gekozen taal.
import { dayKey } from './engine';
import { locale } from './i18n';
import { dueNotes, showDue, type Note } from './notify';
import { app, modOn, t } from './store.svelte';

const hm = (ts: number) => new Date(ts).toLocaleTimeString(locale(app.settings.lang), { hour: 'numeric', minute: '2-digit' });

export function noteText(n: Note): { title: string; body: string } {
  switch (n.kind) {
    case 'med':
      return { title: t('notify.med.title'), body: t('notify.med.body', { name: n.name }) };
    case 'trip30':
      return { title: t('notify.trip30.title', { time: hm(n.time!) }), body: n.name };
    case 'trip0':
      return { title: t('trip.card.now'), body: t('trip.card.text', { title: n.name, time: hm(n.time!) }) };
    case 'guard':
      return { title: t('notify.guard.title'), body: t('notify.guard.body') };
    case 'partner':
      return { title: t('notify.partner.title', { name: n.name }), body: t('notify.partner.body') };
  }
}

export function currentNotes(now: number): Note[] {
  return dueNotes({ meds: app.meds, medLog: app.medLog, dayKey: dayKey(now), trips: app.trips, guard: app.guard, pair: app.pairCache, on: modOn }, now);
}

/** Elke tik: nieuwe meldingen tonen (als ze aan staan). */
export function notifyNow(now: number, first = false) {
  if (!app.settings.notify) return;
  void showDue(currentNotes(now), noteText, first);
}
