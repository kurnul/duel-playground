import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { extname, normalize, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { accept } from './ws.js';
import { openDb } from './db.js';
import { Accounts, Refusal, publicUser } from './accounts.js';
import { Ranking } from './ranking.js';
import { Queue } from './queue.js';
import { Match } from './match.js';
import { randomBytes } from 'node:crypto';
import { Sol } from './sol.js';
import { Chain, isKey, signedBy } from './chain.js';
import { GAME_IDS, STAKES, seasonEnds } from '../shared/catalog.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), PROD = process.env.NODE_ENV === 'production', TRUST = process.env.TRUST_PROXY === '1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

export async function serve({ port = Number(process.env.PORT ?? 3000), env = process.env } = {}) {
  const db = await openDb(env), accounts = new Accounts(db), ranking = new Ranking(db), sol = new Sol(), chain = new Chain(env), nonces = new Map(), players = new Map(), limits = new Map(), files = new Map();
  let closing = false, dirty = true;
  const hub = { ranking, changed() { dirty = true; }, accounts, feed: [], played: 0, demo: 0, bots: env.BOTS !== '0', post(x) { this.feed = [x, ...this.feed].slice(0, 24); this.played++; this.demo += x.stake * 2; } }, seen = new Map();
  hub.queue = new Queue(hub, (two, game) => new Match(hub, two, game));

  // ---- helpers ----
  const ipOf = (req) => (TRUST && req.headers['x-forwarded-for']?.split(',')[0].trim()) || req.socket.remoteAddress;
  const cookie = (req) => /(?:^|;\s*)dp=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
  const secure = (req) => (TRUST && req.headers['x-forwarded-proto']?.startsWith('https')) || req.socket.encrypted;
  const setCookie = (req, res, t) => res.setHeader('set-cookie', `dp=${t ?? ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${t ? 31536000 : 0}${secure(req) ? '; Secure' : ''}`);
  const sameOrigin = (req) => { const o = req.headers.origin; if (!o) return false; try { return new URL(o).host === req.headers.host || new URL(o).host === req.headers['x-forwarded-host']; } catch { return false; } };
  function limit(key, max, ms) { const now = Date.now(), l = limits.get(key); if (!l || l.end < now) { limits.set(key, { n: 1, end: now + ms }); return; } if (++l.n > max) throw new Refusal('Too many tries. Wait a few minutes.', 429); }
  const stats = () => ({ online: Math.max([...players.values()].filter((p) => p.ws).length, [...seen.values()].filter((t) => Date.now() - t < 30000).length), feed: hub.feed, played: hub.played, staked: hub.demo, waiting: hub.queue.list.length, playing: [...players.values()].filter((p) => p.match && p.match.phase === 'live').length, now: Date.now(), seasonEnds: seasonEnds(Date.now()) });
  const body = (req) => new Promise((ok, no) => { let s = ''; req.on('data', (d) => { s += d; if (s.length > 4096) { no(new Refusal('Too much data.', 413)); req.destroy(); } }); req.on('end', () => { try { const v = JSON.parse(s || '{}'); ok(v && typeof v === 'object' ? v : {}); } catch { no(new Refusal('Bad request.')); } }); req.on('error', no); });

  // ---- http api ----
  // real visitors only: one entry per person seen in the last half minute
  const visit = (r) => { const anon = `${r.ip}|${r.req.headers['user-agent']}`; if (r.user) seen.delete(anon); seen.set(r.user ? `u${r.user.id}` : anon, Date.now()); };
  const mine = async (u) => ({ ...publicUser(u), demo: await accounts.purse(u), wallet: (await db.all('select address from wallets where user_id = ?', [u.id]))[0]?.address ?? null });
  const down = (e) => { console.error('[solana]', e.message); throw new Refusal('Solana did not answer. Try again in a minute.', 503); };
  const api = {
    'GET /api/me': async (r) => (visit(r), { user: r.user && await mine(r.user), match: !!(r.user && players.get(r.user.id)?.match), stats: stats() }),
    'GET /api/stats': async (r) => { visit(r); return stats(); },
    'POST /api/demo/refill': async (r) => { need(r); limit(`dr:${r.user.id}`, 6, 36e5); if (await accounts.purse(r.user) >= 100) throw new Refusal('You still have demo SOL to play with.'); await accounts.pay(r.user, 500 + Math.floor(Math.random() * 1500)); return { user: await mine(r.user) }; },
    'POST /api/guest': async (r) => { if (r.user) return { user: await mine(r.user) }; seen.delete(`${r.ip}|${r.req.headers['user-agent']}`); limit(`g:${r.ip}`, 60, 36e5); const u = await accounts.guest(); setCookie(r.req, r.res, await accounts.session(u)); return { user: await mine(u) }; },
    'POST /api/claim': async (r) => { need(r); limit(`c:${r.ip}`, 20, 36e5); await accounts.claim(r.user, r.body.name, r.body.pass); return { user: await mine(r.user) }; },
    'POST /api/login': async (r) => { limit(`l:${r.ip}`, 30, 9e5); limit(`n:${String(r.body.name).toLowerCase().slice(0, 40)}`, 10, 9e5); const u = await accounts.login(r.body.name, r.body.pass); setCookie(r.req, r.res, await accounts.session(u)); return { user: await mine(u) }; },
    'POST /api/logout': async (r) => { await accounts.logout(r.token); setCookie(r.req, r.res, null); if (r.user) players.get(r.user.id)?.ws?.close(4003); return {}; },
    'POST /api/equip': async (r) => { need(r); await accounts.equip(r.user, r.body.slot, r.body.id); return { user: await mine(r.user) }; },
    'GET /api/board': async (r) => ranking.board(r.q.get('b') ?? 'season', r.user, GAME_IDS),
    'GET /api/player': async (r) => { const u = await accounts.byName(r.q.get('name') ?? ''); if (!u) throw new Refusal('No player with that name.', 404); return { user: publicUser(u), ...(await ranking.profile(u)) }; },
    'GET /api/sol': async (r) => { const d = await sol.get(r.q.get('r') ?? 'd'); if (!d) throw new Refusal('The SOL price is not reachable right now.', 503); return d; },
    'GET /api/token': async () => chain.token(),
    'POST /api/wallet/nonce': async (r) => { need(r); limit(`wn:${r.user.id}`, 30, 36e5); const nonce = randomBytes(16).toString('hex'); nonces.set(r.user.id, { nonce, end: Date.now() + 3e5 }); return { nonce }; },
    'POST /api/wallet/link': async (r) => { need(r); const n = nonces.get(r.user.id); nonces.delete(r.user.id); const a = r.body.address; if (!n || n.end < Date.now()) throw new Refusal('That took too long. Try again.'); if (!isKey(a) || !signedBy(a, `Duel Playground wants to link this wallet.\n\nWallet: ${a}\nCode: ${n.nonce}\n\nThis only proves the wallet is yours. It moves no money.`, r.body.sig)) throw new Refusal('The wallet signature did not match.'); await db.batch([['delete from wallets where address = ? or user_id = ?', [a, r.user.id]], ['insert into wallets (user_id, address, at) values (?, ?, ?)', [r.user.id, a, Date.now()]]]); return { user: await mine(r.user) }; },
    'POST /api/wallet/unlink': async (r) => { need(r); await db.run('delete from wallets where user_id = ?', [r.user.id]); return { user: await mine(r.user) }; },
    'GET /api/wallet/balance': async (r) => { need(r); limit(`wb:${r.user.id}`, 60, 6e5); const a = r.q.get('a'); if (!isKey(a)) throw new Refusal('Not a Solana address.'); try { return { lamports: (await chain.rpc('getBalance', [a])).value }; } catch (e) { down(e); } },
    'GET /api/wallet/blockhash': async (r) => { need(r); limit(`wh:${r.user.id}`, 30, 6e5); try { return { blockhash: (await chain.rpc('getLatestBlockhash', [{ commitment: 'confirmed' }])).value.blockhash }; } catch (e) { down(e); } },
    'POST /api/wallet/send': async (r) => { need(r); limit(`ws:${r.user.id}`, 20, 6e5); if (typeof r.body.tx !== 'string' || !/^[A-Za-z0-9+/=]{100,1700}$/.test(r.body.tx)) throw new Refusal('Bad transaction.'); try { return { sig: await chain.rpc('sendTransaction', [r.body.tx, { encoding: 'base64', preflightCommitment: 'confirmed' }]) }; } catch (e) { down(e); } },
    'GET /api/selftest': async (r) => { limit('selftest', 12, 36e5); const host = r.req.headers.host, base = `https://${host}`, log = [], t0 = Date.now(), say = (x) => log.push(`${Date.now() - t0}ms ${x}`); const g = await fetch(`${base}/api/guest`, { method: 'POST', headers: { origin: base } }); const cookie = g.headers.get('set-cookie')?.split(';')[0]; say(`guest ${g.status}`); await new Promise((ok) => { const w = new WebSocket(`wss://${host}/ws`, { headers: { cookie, origin: base } }); let seat, mv = 0; const end = setTimeout(() => { say('time up'); ok(); w.close(); }, 45000); w.onerror = (e) => { say('error ' + (e.message || e.error?.message)); clearTimeout(end); ok(); }; w.onclose = (e) => say(`closed ${e.code}`); w.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'hello') { say(`hello ${m.user.name} ${m.user.demo}`); w.send(JSON.stringify({ t: 'queue', games: ['dots'], stake: 50 })); } if (m.t === 'found') { seat = m.m.seat; say(`found ${m.m.foe.name} bot=${m.m.foe.bot}`); w.send(JSON.stringify({ t: 'ready', id: m.m.id })); } if (m.t === 'start') say('start'); if (m.t === 'g' && m.e === 'turn' && m.s.turn === seat) { const f = m.s.lines.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0); mv++; w.send(JSON.stringify({ t: 'g', k: 'line', i: f[Math.floor(Math.random() * f.length)] })); } if (m.t === 'over') { say(`over ${m.score} after ${mv} moves, demo ${m.demo}`); clearTimeout(end); ok(); w.close(); } }; }); return { log }; },
    'GET /healthz': async () => ({ ok: true }),
  };
  const need = (r) => { if (!r.user) throw new Refusal('Sign in first.', 401); };

  async function file(path) {
    const rel = normalize(path === '/' ? '/index.html' : path), full = join(ROOT, rel.startsWith('/shared/') ? rel : `/public${rel}`), type = TYPES[extname(full)];
    if (!type || rel.includes('..') || rel.includes('\0')) return null;
    if (PROD && files.has(full)) return files.get(full);
    try { const data = await readFile(full), f = { data, type, gz: /text|json|svg/.test(type) ? gzipSync(data) : null, tag: `"${createHash('sha1').update(data).digest('base64url').slice(0, 16)}"` }; files.set(full, f); return f; } catch { return null; }
  }
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'same-origin'); res.setHeader('x-frame-options', 'DENY');
    res.setHeader('content-security-policy', "default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      const fn = api[`${req.method} ${url.pathname}`];
      if (fn) {
        if (req.method === 'POST' && !sameOrigin(req)) throw new Refusal('Blocked: wrong origin.', 403);
        const token = cookie(req), r = { req, res, token, q: url.searchParams, ip: ipOf(req), user: await accounts.byToken(token), body: req.method === 'POST' ? await body(req) : null };
        const out = await fn(r); res.writeHead(200, { 'content-type': TYPES['.webmanifest'].replace('manifest+', ''), 'cache-control': 'no-store' }); return res.end(JSON.stringify(out));
      }
      if (url.pathname.startsWith('/api/')) throw new Refusal('Not found.', 404);
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Refusal('Not allowed.', 405);
      const f = (await file(decodeURIComponent(url.pathname))) ?? (extname(url.pathname) ? null : await file('/')); if (!f) throw new Refusal('Not found.', 404);
      res.setHeader('etag', f.tag); res.setHeader('cache-control', f.type === 'font/woff' ? 'public, max-age=604800' : 'no-cache'); res.setHeader('vary', 'accept-encoding');
      if (req.headers['if-none-match'] === f.tag) { res.writeHead(304); return res.end(); }
      const gz = f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] ?? ''); if (gz) res.setHeader('content-encoding', 'gzip');
      res.writeHead(200, { 'content-type': f.type, 'content-length': (gz ? f.gz : f.data).length }); res.end(req.method === 'HEAD' ? undefined : gz ? f.gz : f.data);
    } catch (e) {
      if (!(e instanceof Refusal)) console.error('[http]', e);
      if (!res.headersSent) { res.writeHead(e.status ?? 500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: e instanceof Refusal ? e.message : 'Something went wrong. Try again.' })); }
    }
  });

  // ---- live connections ----
  const on = {
    queue: (p, m) => { if (p.match?.phase === 'over') p.match.leaveResult(p.match.seat(p)); const w = Array.isArray(m.games) ? GAME_IDS.filter((g) => m.games.includes(g)) : null; p.stake = STAKES.includes(m.stake) && m.stake <= (p.user.demo ?? 0) ? m.stake : 0; hub.queue.add(p, w?.length ? w : null); },
    cancel: (p) => { hub.queue.remove(p); p.send({ t: 'idle' }); },
    ready: (p, m) => p.match?.id === m.id && p.match.setReady(p.match.seat(p)),
    g: (p, m) => p.match?.input(p.match.seat(p), m),
    react: (p, m) => p.match?.react(p.match.seat(p), m.i),
    quit: (p) => { if (p.match) p.match.quit(p.match.seat(p)); },
    rematch: (p) => (p.match ? p.match.rematch(p.match.seat(p)) : p.send({ t: 'rematch', gone: true })),
  };
  server.on('upgrade', async (req, raw, head) => {
    raw.on('error', () => {});
    try {
      if (closing || !['/ws', '/api/server'].includes(new URL(req.url, 'http://x').pathname) || !sameOrigin(req)) { console.warn('[ws refused]', req.url, req.headers.origin, req.headers.host); return raw.end('HTTP/1.1 403 Forbidden\r\n\r\n'); }
      let user = await accounts.byToken(cookie(req)); if (!user && env.VERCEL && !env.TURSO_DATABASE_URL && cookie(req)) { limit(`g:${ipOf(req)}`, 60, 36e5); user = await accounts.guest(); console.warn('[ws] unknown player, no shared database: seated as a new guest'); } if (user) await accounts.purse(user); if (!user) return raw.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
      const ws = accept(req, raw, head); if (!ws) return;
      let p = players.get(user.id);
      if (!p) { p = { user, ws: null, match: null, wants: null, send(m) { this.ws?.send(m); } }; players.set(user.id, p); }
      if (p.ws) { const old = p.ws; p.ws = null; hub.queue.remove(p); old.close(4001); if (p.match) p.match.drop(p.match.seat(p)); } // one seat per account: the newest tab wins
      p.ws = ws; accounts.live.set(user.id, p.user); let tokens = 90, last = Date.now();
      ws.on('message', (text) => {
        const now = Date.now(); tokens = Math.min(90, tokens + (now - last) * 0.045); last = now;
        if (--tokens < 0) { if (tokens < -200) ws.close(4008); return; }          // flood protection
        let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return;
        if (m.t === 'ping') return ws.send({ t: 'pong', c: m.c, now });
        if (Object.hasOwn(on, m.t)) try { on[m.t](p, m); } catch (e) { console.error('[ws]', e); }
      });
      ws.on('close', () => { if (p.ws !== ws) return; p.ws = null; hub.queue.remove(p); if (p.match) p.match.drop(p.match.seat(p)); hub.changed(); });
      seen.set(`u${user.id}`, Date.now()); ws.send({ t: 'hello', user: { ...publicUser(p.user), demo: p.user.demo }, stats: stats(), match: !!p.match }); hub.changed();
      if (p.match) p.match.back(p.match.seat(p));
    } catch (e) { console.error('[upgrade]', e); raw.destroy(); }
  });
  const beat = setInterval(() => { for (const p of players.values()) if (p.ws) { if (!p.ws.alive) p.ws.raw.destroy(); else { p.ws.alive = false; p.ws.ping(); } } else if (!p.match && !(p.cool > Date.now())) players.delete(p.user.id); for (const id of accounts.live.keys()) if (!players.has(id)) accounts.live.delete(id); const now = Date.now(); for (const [k, t] of seen) if (now - t > 60000) seen.delete(k); for (const [k, l] of limits) if (l.end < now) limits.delete(k); }, 12000);
  const news = setInterval(() => { if (!dirty) return; dirty = false; const s = stats(); for (const p of players.values()) if (!p.match) p.send({ t: 'stats', ...s }); }, 1500);
  beat.unref(); news.unref();

  if (port !== null) await new Promise((r) => server.listen(port, '0.0.0.0', r));
  const stop = async () => {
    if (closing) return; closing = true; clearInterval(beat); clearInterval(news); clearInterval(hub.queue.t);
    const live = new Set([...players.values()].map((p) => p.match).filter(Boolean)); await Promise.allSettled([...live].map((m) => m.settling));
    live.forEach((m) => { if (!m.settling) m.cancel('The server is restarting, so this match does not count.'); });
    for (const p of players.values()) p.ws?.close(1012); server.close(); server.closeAllConnections?.(); db.close();
  };
  return { server, port: server.address()?.port, stop, hub, players, db, kind: db.kind };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve(); console.log(`Duel Playground is open on http://localhost:${s.port}  (${s.kind})`);
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => { await s.stop(); process.exit(0); });
}
