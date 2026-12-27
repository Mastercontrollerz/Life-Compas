// Praat met de Kompas-server: koppeling met je partner en agenda's ophalen.
import { normalizeIcalUrl, parseIcs, type CalEvent } from './ical';

export interface Proposal {
  id: string;
  from: string;
  what: string;
  start: number;
  end: number;
  status: 'open' | 'ja' | 'nee';
  at: number;
}
export interface PairView {
  pairId: string;
  me: string;
  members: { id: string; name: string }[];
  code: string | null;
  proposals: Proposal[];
  items: { id: string; text: string; by: string; at: number }[];
}
export interface PartnerLink {
  server: string;
  pairId: string;
  token: string;
}

/** De eigen server: dezelfde plek als waar de app vandaan komt. */
export const ownServer = () => location.origin;
const api = (server: string) => `${server.replace(/\/+$/, '')}/api`;

async function req<T>(url: string, init: RequestInit = {}, token?: string): Promise<T> {
  const r = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(12_000)
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((body as { error?: string }).error ?? `fout ${r.status}`);
  return body as T;
}

/** Draait er een Kompas-server op dit adres? */
export async function hasServer(server: string): Promise<boolean> {
  try {
    const r = await req<{ kompas?: boolean }>(`${api(server)}/health`);
    return !!r.kompas;
  } catch {
    return false;
  }
}

export const createPair = (server: string, name: string) =>
  req<PairView & { token: string }>(`${api(server)}/pair`, { method: 'POST', body: JSON.stringify({ name }) });
export const joinPair = (server: string, code: string, name: string) =>
  req<PairView & { token: string }>(`${api(server)}/pair/join`, { method: 'POST', body: JSON.stringify({ code, name }) });
export const getPair = (l: PartnerLink) => req<PairView>(`${api(l.server)}/pair/${l.pairId}`, {}, l.token);
export const newCode = (l: PartnerLink) => req<PairView>(`${api(l.server)}/pair/${l.pairId}/code`, { method: 'POST', body: '{}' }, l.token);
export const leavePair = (l: PartnerLink) => req<{ ok: boolean }>(`${api(l.server)}/pair/${l.pairId}/leave`, { method: 'POST', body: '{}' }, l.token);
export const propose = (l: PartnerLink, what: string, start: number, end: number) =>
  req<PairView>(`${api(l.server)}/pair/${l.pairId}/proposals`, { method: 'POST', body: JSON.stringify({ what, start, end }) }, l.token);
export const answer = (l: PartnerLink, id: string, status: 'ja' | 'nee' | 'weg') =>
  req<PairView>(`${api(l.server)}/pair/${l.pairId}/proposals/${id}`, { method: 'POST', body: JSON.stringify({ status }) }, l.token);
export const addItem = (l: PartnerLink, text: string) =>
  req<PairView>(`${api(l.server)}/pair/${l.pairId}/items`, { method: 'POST', body: JSON.stringify({ text }) }, l.token);
export const removeItem = (l: PartnerLink, id: string) =>
  req<PairView>(`${api(l.server)}/pair/${l.pairId}/items/${id}`, { method: 'POST', body: JSON.stringify({ remove: true }) }, l.token);
export const feedLink = async (l: PartnerLink) => {
  const r = await req<{ feed: string }>(`${api(l.server)}/pair/${l.pairId}/feed`, { method: 'POST', body: '{}' }, l.token);
  return `${l.server.replace(/\/+$/, '')}${r.feed}`;
};

/** Eén agenda ophalen via de eigen server en de afspraken tussen from en to teruggeven. */
export async function fetchCalendar(url: string, from: number, to: number): Promise<CalEvent[]> {
  const r = await fetch(`${api(ownServer())}/ical?url=${encodeURIComponent(normalizeIcalUrl(url))}`, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) {
    const b = await r.json().catch(() => ({}));
    throw new Error((b as { error?: string }).error ?? `fout ${r.status}`);
  }
  return parseIcs(await r.text(), from, to);
}
