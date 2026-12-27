// Kompas-server: serveert de app en een kleine API voor de koppeling met je partner.
// Geen extra pakketten nodig: alleen Node zelf. Gegevens staan in één JSON-bestand in DATA_DIR.
import { createServer as httpServer } from 'node:http';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync, createReadStream } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

// Leesbare code zonder letters die op elkaar lijken (geen 0/O, 1/I/L).
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_TTL = 24 * 60 * 60 * 1000;
const MAX_BODY = 16 * 1024;
const MAX_PROPOSALS = 100;
const MAX_ITEMS = 100;

const sha = (s) => createHash('sha256').update(s).digest('hex');
const id = () => randomBytes(9).toString('base64url');
const code = () => Array.from(randomBytes(8), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
const clean = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const sameHash = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Opslag in één bestand; schrijven gaat via een tijdelijk bestand, zodat het nooit half kapot is. */
function store(dir) {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'pairs.json');
  let db = { pairs: {} };
  if (existsSync(file)) {
    try {
      db = JSON.parse(readFileSync(file, 'utf8'));
      if (!db || typeof db.pairs !== 'object') db = { pairs: {} };
    } catch {
      db = { pairs: {} };
    }
  }
  return {
    db,
    save() {
      writeFileSync(file + '.tmp', JSON.stringify(db));
      renameSync(file + '.tmp', file);
    }
  };
}

// Agenda's ophalen mag alleen bij bekende agenda-diensten (zo kan de server niet misbruikt worden).
const ICAL_HOSTS = [/^calendar\.google\.com$/, /^([a-z0-9-]+\.)*icloud\.com$/, /^outlook\.(live|office365)\.com$/, /^outlook\.office\.com$/];
const ICAL_MAX = 3 * 1024 * 1024;
const ICAL_CACHE_MS = 10 * 60 * 1000;

export function icalAllowed(raw, extra = []) {
  let u;
  try {
    u = new URL(String(raw).trim().replace(/^webcals?:\/\//i, 'https://'));
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null;
  const host = u.hostname.toLowerCase();
  return ICAL_HOSTS.some((r) => r.test(host)) || extra.includes(host) ? u : null;
}

const fmtIcs = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escIcs = (v) => String(v).replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/** Eenvoudige rem per IP-adres, tegen raden van codes. */
function limiter(max, windowMs) {
  const hits = new Map();
  return (key, now) => {
    const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    list.push(now);
    hits.set(key, list);
    return list.length <= max;
  };
}

export function createServer({ dataDir, staticDir, now = () => Date.now(), fetchImpl = fetch, icalExtraHosts = [] } = {}) {
  const st = store(dataDir);
  const icalCache = new Map();
  const icalLimit = limiter(60, 10 * 60 * 1000);
  const joinLimit = limiter(20, 10 * 60 * 1000);
  const anyLimit = limiter(600, 60 * 1000);

  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
    res.end(body === undefined ? '' : JSON.stringify(body));
  };

  const readBody = (req) =>
    new Promise((ok, fail) => {
      let size = 0;
      const chunks = [];
      req.on('data', (c) => {
        size += c.length;
        if (size <= MAX_BODY) chunks.push(c);
      });
      req.on('end', () => {
        if (size > MAX_BODY) return fail(new Error('te groot'));
        try {
          ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
        } catch {
          fail(new Error('geen json'));
        }
      });
      req.on('error', fail);
    });

  /** Lid van een koppeling vinden aan de hand van zijn sleutel. */
  const member = (pair, req) => {
    const auth = req.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return null;
    const h = sha(token);
    return pair.members.find((m) => sameHash(m.tokenHash, h)) ?? null;
  };

  const view = (pair, me) => ({
    pairId: pair.id,
    me: me.id,
    members: pair.members.map((m) => ({ id: m.id, name: m.name })),
    code: pair.members.length < 2 && pair.codeUntil > now() ? pair.code : null,
    proposals: pair.proposals,
    items: pair.items
  });

  async function api(req, res, path) {
    const ip = req.socket.remoteAddress ?? '?';
    if (!anyLimit(ip, now())) return send(res, 429, { error: 'te veel verzoeken' });
    const parts = path.split('/').filter(Boolean); // ['api', ...]
    const method = req.method ?? 'GET';

    if (parts[1] === 'health') return send(res, 200, { ok: true, kompas: true });

    // Agenda ophalen voor de app (de browser mag dat zelf niet, door CORS).
    if (parts[1] === 'ical' && method === 'GET') {
      const u = icalAllowed(new URL(req.url, 'http://x').searchParams.get('url') ?? '', icalExtraHosts);
      if (!u) return send(res, 400, { error: 'alleen links van Google, Apple (iCloud) of Outlook' });
      const key = u.toString();
      const hit = icalCache.get(key);
      if (hit && now() - hit.at < ICAL_CACHE_MS) {
        res.writeHead(200, { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(hit.text);
      }
      if (!icalLimit(ip, now())) return send(res, 429, { error: 'te veel verzoeken' });
      try {
        const r = await fetchImpl(key, { redirect: 'follow', signal: AbortSignal.timeout(10_000) });
        if (!r.ok) return send(res, 502, { error: `agenda gaf ${r.status}` });
        // Ook na doorverwijzen moet het een bekende dienst zijn.
        if (r.url && !icalAllowed(r.url, icalExtraHosts)) return send(res, 502, { error: 'onverwachte doorverwijzing' });
        const text = await r.text();
        if (text.length > ICAL_MAX || !text.includes('BEGIN:VCALENDAR')) return send(res, 502, { error: 'geen agenda' });
        icalCache.set(key, { at: now(), text });
        if (icalCache.size > 50) icalCache.delete(icalCache.keys().next().value);
        res.writeHead(200, { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(text);
      } catch {
        return send(res, 502, { error: 'agenda niet bereikbaar' });
      }
    }

    // Eigen Kompas-agenda: goedgekeurde samen-voorstellen, als iCal om toe te voegen in Google of Apple.
    if (parts[1] === 'feed' && parts[2] && method === 'GET') {
      const k = parts[2].replace(/\.ics$/, '');
      const pair = Object.values(st.db.pairs).find((p) => p.feedKey && sameHash(sha(k), p.feedKey));
      if (!pair) return send(res, 404, { error: 'onbekend' });
      const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kompas//NL', 'X-WR-CALNAME:Kompas samen'];
      for (const p of pair.proposals.filter((x) => x.status === 'ja')) {
        lines.push('BEGIN:VEVENT', `UID:${p.id}@kompas`, `DTSTAMP:${fmtIcs(p.answeredAt ?? p.at)}`, `DTSTART:${fmtIcs(p.start)}`, `DTEND:${fmtIcs(p.end)}`, `SUMMARY:${escIcs(p.what)}`, 'END:VEVENT');
      }
      lines.push('END:VCALENDAR');
      res.writeHead(200, { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(lines.join('\r\n'));
    }

    let body = {};
    if (method === 'POST' || method === 'PUT') {
      try {
        body = await readBody(req);
      } catch (e) {
        return send(res, 400, { error: String(e.message) });
      }
    }

    // Nieuwe koppeling starten: je krijgt een code voor je partner.
    if (parts[1] === 'pair' && parts.length === 2 && method === 'POST') {
      const token = randomBytes(24).toString('base64url');
      const me = { id: id(), name: clean(body.name, 40) || 'Ik', tokenHash: sha(token) };
      const pair = { id: id(), code: code(), codeUntil: now() + CODE_TTL, members: [me], proposals: [], items: [], at: now() };
      st.db.pairs[pair.id] = pair;
      st.save();
      return send(res, 201, { ...view(pair, me), token });
    }

    // Meedoen met een code.
    if (parts[1] === 'pair' && parts[2] === 'join' && method === 'POST') {
      if (!joinLimit(ip, now())) return send(res, 429, { error: 'te veel pogingen' });
      const c = clean(body.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
      const pair = Object.values(st.db.pairs).find((p) => p.code === c && p.codeUntil > now() && p.members.length < 2);
      if (!pair) return send(res, 404, { error: 'code onbekend of verlopen' });
      const token = randomBytes(24).toString('base64url');
      const me = { id: id(), name: clean(body.name, 40) || 'Partner', tokenHash: sha(token) };
      pair.members.push(me);
      pair.code = null;
      st.save();
      return send(res, 201, { ...view(pair, me), token });
    }

    // Alles hieronder: /api/pair/:id/... met sleutel.
    if (parts[1] !== 'pair' || !parts[2]) return send(res, 404, { error: 'onbekend' });
    const pair = st.db.pairs[parts[2]];
    const me = pair ? member(pair, req) : null;
    if (!pair || !me) return send(res, 403, { error: 'geen toegang' });

    if (parts.length === 3 && method === 'GET') return send(res, 200, view(pair, me));

    // Agenda-link voor goedgekeurde samen-momenten (nieuwe link maakt de oude ongeldig).
    if (parts[3] === 'feed' && method === 'POST') {
      const k = randomBytes(18).toString('base64url');
      pair.feedKey = sha(k);
      st.save();
      return send(res, 200, { feed: `/api/feed/${k}.ics` });
    }

    // Ontkoppelen: jij verdwijnt; als niemand overblijft, gaat alles weg.
    if (parts[3] === 'leave' && method === 'POST') {
      pair.members = pair.members.filter((m) => m.id !== me.id);
      if (!pair.members.length) delete st.db.pairs[pair.id];
      else {
        pair.code = code();
        pair.codeUntil = now() + CODE_TTL;
      }
      st.save();
      return send(res, 200, { ok: true });
    }

    // Een nieuwe code voor opnieuw koppelen.
    if (parts[3] === 'code' && method === 'POST') {
      if (pair.members.length >= 2) return send(res, 409, { error: 'al gekoppeld' });
      pair.code = code();
      pair.codeUntil = now() + CODE_TTL;
      st.save();
      return send(res, 200, view(pair, me));
    }

    // Voorstel: wat en wanneer. De ander zegt ja of nee.
    if (parts[3] === 'proposals' && parts.length === 4 && method === 'POST') {
      const what = clean(body.what, 120);
      const start = Number(body.start);
      const end = Number(body.end);
      if (!what || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) return send(res, 400, { error: 'ongeldig voorstel' });
      const p = { id: id(), from: me.id, what, start, end, status: 'open', at: now() };
      pair.proposals = [...pair.proposals, p].slice(-MAX_PROPOSALS);
      st.save();
      return send(res, 201, view(pair, me));
    }
    if (parts[3] === 'proposals' && parts[4] && method === 'POST') {
      const p = pair.proposals.find((x) => x.id === parts[4]);
      if (!p) return send(res, 404, { error: 'onbekend voorstel' });
      const status = body.status;
      if (status === 'weg') {
        if (p.from !== me.id) return send(res, 403, { error: 'alleen wie het voorstelde' });
        pair.proposals = pair.proposals.filter((x) => x.id !== p.id);
      } else {
        if (p.from === me.id) return send(res, 403, { error: 'de ander beslist' });
        if (status !== 'ja' && status !== 'nee') return send(res, 400, { error: 'ja of nee' });
        p.status = status;
        p.answeredAt = now();
      }
      st.save();
      return send(res, 200, view(pair, me));
    }

    // Gedeelde samen-lijst.
    if (parts[3] === 'items' && parts.length === 4 && method === 'POST') {
      const text = clean(body.text, 120);
      if (!text) return send(res, 400, { error: 'leeg' });
      pair.items = [...pair.items, { id: id(), text, by: me.id, at: now() }].slice(-MAX_ITEMS);
      st.save();
      return send(res, 201, view(pair, me));
    }
    if (parts[3] === 'items' && parts[4] && method === 'POST' && body.remove) {
      pair.items = pair.items.filter((x) => x.id !== parts[4]);
      st.save();
      return send(res, 200, view(pair, me));
    }

    return send(res, 404, { error: 'onbekend' });
  }

  function serveStatic(req, res, path) {
    if (!staticDir) return send(res, 404, { error: 'geen app' });
    const root = resolve(staticDir);
    let file = normalize(join(root, decodeURIComponent(path)));
    if (!file.startsWith(root)) return send(res, 403, { error: 'nee' });
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html');
    const name = file.slice(root.length);
    const cache =
      name === '/index.html' || name === '/sw.js' ? 'no-cache' : name.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' });
    createReadStream(file).pipe(res);
  }

  return httpServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    const path = url.pathname;
    if (path.startsWith('/api/')) {
      // Koppelen kan ook tussen twee aparte installaties: andere herkomst toestaan (zonder cookies).
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      if (req.method === 'OPTIONS') return send(res, 204);
      try {
        return await api(req, res, path);
      } catch {
        return send(res, 500, { error: 'fout' });
      }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'nee' });
    return serveStatic(req, res, path);
  });
}

// Direct gestart (node server/server.mjs): luisteren op PORT.
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 8080);
  // Extra agenda-diensten (bijv. je eigen Nextcloud): ICAL_EXTRA_HOSTS=cloud.voorbeeld.be,agenda.voorbeeld.nl
  const icalExtraHosts = (process.env.ICAL_EXTRA_HOSTS ?? '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
  createServer({ dataDir: process.env.DATA_DIR ?? './data', staticDir: process.env.STATIC_DIR ?? './dist', icalExtraHosts }).listen(port, () => {
    console.log(`Kompas draait op poort ${port}`);
  });
}
