import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, icalAllowed } from './server.mjs';

let base, srv, dir;
beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'kompas-'));
  mkdirSync(join(dir, 'dist/assets'), { recursive: true });
  writeFileSync(join(dir, 'dist/index.html'), '<!doctype html><title>Kompas</title>');
  writeFileSync(join(dir, 'dist/assets/a.js'), 'x');
  const fakeFetch = async (url) => ({ ok: true, url, text: async () => 'BEGIN:VCALENDAR\r\nEND:VCALENDAR' });
  srv = createServer({ dataDir: join(dir, 'data'), staticDir: join(dir, 'dist'), fetchImpl: fakeFetch });
  await new Promise((ok) => srv.listen(0, ok));
  base = `http://127.0.0.1:${srv.address().port}`;
});
afterAll(() => {
  srv.close();
  rmSync(dir, { recursive: true, force: true });
});

const call = async (method, path, body, token) => {
  const r = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: r.status, body: await r.json().catch(() => null) };
};

describe('kompas-server', () => {
  it('serveert de app met juiste caching', async () => {
    const r = await fetch(base + '/week');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('no-cache');
    expect(await r.text()).toContain('Kompas');
    const a = await fetch(base + '/assets/a.js');
    expect(a.headers.get('cache-control')).toContain('immutable');
    const evil = await fetch(base + '/..%2f..%2fetc/passwd');
    expect(evil.status).toBe(403);
  });

  it('koppelt twee mensen, met voorstellen', async () => {
    expect((await call('GET', '/api/health')).body.ok).toBe(true);
    const a = await call('POST', '/api/pair', { name: 'Pj' });
    expect(a.status).toBe(201);
    expect(a.body.code).toMatch(/^[A-Z2-9]{8}$/);
    const id = a.body.pairId;

    expect((await call('GET', `/api/pair/${id}`)).status).toBe(403);
    expect((await call('GET', `/api/pair/${id}`, null, 'fout')).status).toBe(403);
    expect((await call('POST', '/api/pair/join', { code: 'XXXXXXXX', name: 'B' })).status).toBe(404);

    const b = await call('POST', '/api/pair/join', { code: a.body.code.toLowerCase(), name: 'Sam' });
    expect(b.status).toBe(201);
    expect(b.body.members.map((m) => m.name)).toEqual(['Pj', 'Sam']);
    expect(b.body.code).toBeNull();
    // Derde persoon kan niet meer meedoen.
    expect((await call('POST', '/api/pair/join', { code: a.body.code, name: 'C' })).status).toBe(404);

    const p = await call('POST', `/api/pair/${id}/proposals`, { what: 'Wandelen', start: 1000, end: 2000 }, a.body.token);
    expect(p.status).toBe(201);
    const pid = p.body.proposals[0].id;
    // Wie voorstelt, beslist niet zelf.
    expect((await call('POST', `/api/pair/${id}/proposals/${pid}`, { status: 'ja' }, a.body.token)).status).toBe(403);
    const ok = await call('POST', `/api/pair/${id}/proposals/${pid}`, { status: 'ja' }, b.body.token);
    expect(ok.body.proposals[0].status).toBe('ja');
    expect((await call('POST', `/api/pair/${id}/proposals`, { what: 'x', start: 5, end: 1 }, a.body.token)).status).toBe(400);

    const it1 = await call('POST', `/api/pair/${id}/items`, { text: 'Samen koken' }, b.body.token);
    expect(it1.body.items[0].text).toBe('Samen koken');

    // Ontkoppelen: er komt een nieuwe code voor wie overblijft.
    expect((await call('POST', `/api/pair/${id}/leave`, {}, b.body.token)).status).toBe(200);
    const left = await call('GET', `/api/pair/${id}`, null, a.body.token);
    expect(left.body.members).toHaveLength(1);
    expect(left.body.code).toMatch(/^[A-Z2-9]{8}$/);
    expect((await call('GET', `/api/pair/${id}`, null, b.body.token)).status).toBe(403);
  });

  it('haalt alleen agenda-links van bekende diensten op', async () => {
    expect(icalAllowed('https://calendar.google.com/calendar/ical/x/private-y/basic.ics')).not.toBeNull();
    expect(icalAllowed('webcal://p42-caldav.icloud.com/published/2/abc')).not.toBeNull();
    expect(icalAllowed('http://calendar.google.com/x')).toBeNull();
    expect(icalAllowed('https://169.254.169.254/latest')).toBeNull();
    expect(icalAllowed('https://calendar.google.com.evil.be/x')).toBeNull();
    expect(icalAllowed('https://user:pw@calendar.google.com/x')).toBeNull();
    const ok = await fetch(base + '/api/ical?url=' + encodeURIComponent('https://calendar.google.com/calendar/ical/a/basic.ics'));
    expect(ok.status).toBe(200);
    expect(await ok.text()).toContain('VCALENDAR');
    expect((await fetch(base + '/api/ical?url=' + encodeURIComponent('http://localhost:22'))).status).toBe(400);
  });

  it('geeft een agenda-link met goedgekeurde samen-momenten', async () => {
    const a = await call('POST', '/api/pair', { name: 'A' });
    const b = await call('POST', '/api/pair/join', { code: a.body.code, name: 'B' });
    const id = a.body.pairId;
    const p = await call('POST', `/api/pair/${id}/proposals`, { what: 'Wandelen', start: Date.UTC(2026, 11, 19, 13), end: Date.UTC(2026, 11, 19, 16) }, a.body.token);
    await call('POST', `/api/pair/${id}/proposals/${p.body.proposals[0].id}`, { status: 'ja' }, b.body.token);
    const f = await call('POST', `/api/pair/${id}/feed`, {}, a.body.token);
    const ics = await (await fetch(base + f.body.feed)).text();
    expect(ics).toContain('SUMMARY:Wandelen');
    expect(ics).toContain('DTSTART:20261219T130000Z');
    expect((await fetch(base + '/api/feed/fout.ics')).status).toBe(404);
  });

  it('weigert te grote of kapotte verzoeken', async () => {
    expect((await call('POST', '/api/pair', 'x'.repeat(20000))).status).toBe(400);
    const r = await fetch(base + '/api/pair', { method: 'POST', body: '{kapot' });
    expect(r.status).toBe(400);
  });
});
