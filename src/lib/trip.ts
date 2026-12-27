// Vertrekseintje: rijtijd via OpenStreetMap (gratis, zonder sleutel) en een knop naar Waze.
// Adressen zoeken met Nominatim, de route met de openbare OSRM-server.
// Waze zelf geeft geen rijtijd door, dus Kompas rekent met OSM en een ruime marge.

export interface Place {
  label: string;
  lat: number;
  lon: number;
}

export interface Trip {
  id: string;
  title: string;
  to: Place;
  /** Wanneer je er moet zijn. */
  arrive: number;
  /** Rijtijd volgens OSM, in minuten (zonder file). */
  drive: number;
  /** Extra marge in minuten (parkeren, file). */
  buffer: number;
}

/** OSM rekent zonder file: tel er een vijfde bij, minstens 2 minuten. */
export function realisticMinutes(drive: number): number {
  return Math.ceil(drive + Math.max(2, drive * 0.2));
}

/** Wanneer moet je vertrekken? */
export function leaveAt(trip: Pick<Trip, 'arrive' | 'drive' | 'buffer'>): number {
  return trip.arrive - (realisticMinutes(trip.drive) + trip.buffer) * 60_000;
}

/** De eerstvolgende rit waarvoor je nog moet vertrekken (tot 15 minuten te laat). */
export function nextTrip(trips: Trip[], now: number): { trip: Trip; leave: number; minutes: number } | null {
  const open = trips
    .map((trip) => ({ trip, leave: leaveAt(trip) }))
    .filter((x) => x.trip.arrive > now && x.leave > now - 15 * 60_000)
    .sort((a, b) => a.leave - b.leave);
  const first = open[0];
  return first ? { ...first, minutes: Math.round((first.leave - now) / 60_000) } : null;
}

/** Oude ritten opruimen (meer dan een uur voorbij). */
export function pruneTrips(trips: Trip[], now: number): Trip[] {
  return trips.filter((x) => x.arrive > now - 60 * 60_000);
}

export const wazeLink = (p: Place) => `https://waze.com/ul?ll=${p.lat.toFixed(6)},${p.lon.toFixed(6)}&navigate=yes`;
export const mapsLink = (p: Place) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat.toFixed(6)},${p.lon.toFixed(6)}`;

type Fetch = typeof fetch;

/** Een adres opzoeken. Geeft null als er niets gevonden is. */
export async function geocode(query: string, lang: string, fetchImpl: Fetch = fetch): Promise<Place | null> {
  const q = query.trim();
  if (!q) return null;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=${encodeURIComponent(lang)}&q=${encodeURIComponent(q)}`;
  const res = await fetchImpl(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`OSM ${res.status}`);
  const list = (await res.json()) as { lat: string; lon: string; display_name: string }[];
  const hit = list[0];
  if (!hit) return null;
  return { label: shortLabel(hit.display_name), lat: Number(hit.lat), lon: Number(hit.lon) };
}

/** "Kerkstraat 1, Gent, Oost-Vlaanderen, Vlaanderen, 9000, België" -> de eerste drie stukken. */
export function shortLabel(name: string): string {
  return name.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 3).join(', ');
}

/** Rijtijd in minuten tussen twee plaatsen. */
export async function driveMinutes(from: Place, to: Place, fetchImpl: Fetch = fetch): Promise<number> {
  const url = `https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}?overview=false`;
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`OSRM ${res.status}`);
  const data = (await res.json()) as { code: string; routes?: { duration: number }[] };
  const sec = data.routes?.[0]?.duration;
  if (data.code !== 'Ok' || sec === undefined) throw new Error('geen route');
  return Math.max(1, Math.round(sec / 60));
}
