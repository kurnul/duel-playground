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
import { NAMES, makeBot } from './bots.js';
import { randomBytes } from 'node:crypto';
import { Sol } from './sol.js'; import { Saves } from './saves.js';
import { Chain, isKey, signedBy } from './chain.js';
import { GAME_IDS, STAKES, seasonEnds } from '../shared/catalog.js'; import { powerOf } from '../shared/pets.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), PROD = process.env.NODE_ENV === 'production', TRUST = process.env.TRUST_PROXY === '1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

export async function serve({ port = Number(process.env.PORT ?? 3000), env = process.env } = {}) {
  const db = await openDb(env), accounts = new Accounts(db), ranking = new Ranking(db), sol = new Sol(), chain = new Chain(env), nonces = new Map(), players = new Map(), limits = new Map(), files = new Map();
  const saves = accounts.saves = new Saves(db, accounts, env);
  let closing = false, dirty = true;
  const hub = { ranking, changed() { dirty = true; }, accounts, feed: [], played: 0, demo: 0, bots: env.BOTS !== '0', post(x) { this.feed = [x, ...this.feed].slice(0, 30); dirty = true; if (x.kind === 'end') { this.played++; this.demo += x.stake * 2; } } }, seen = new Map();
  hub.queue = new Queue(hub, (two, game) => new Match(hub, two, game));

  // ---- helpers ----
  const ipOf = (req) => (TRUST && req.headers['x-forwarded-for']?.split(',')[0].trim()) || req.socket.remoteAddress;
  const cookie = (req) => /(?:^|;\s*)dp=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
  const saved = (req) => /(?:^|;\s*)dps=([\w.-]+)/.exec(req.headers.cookie ?? '')?.[1], who = (req) => saves.who(cookie(req), saved(req), (u) => players.get(u.id)?.match);
  const secure = (req) => (TRUST && req.headers['x-forwarded-proto']?.startsWith('https')) || req.socket.encrypted;
  const setCookie = (req, res, t) => { res.token = t; res.setHeader('set-cookie', `dp=${t ?? ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${t ? 31536000 : 0}${secure(req) ? '; Secure' : ''}`); };
  const sameOrigin = (req) => { const o = req.headers.origin; if (!o) return false; try { return new URL(o).host === req.headers.host || new URL(o).host === req.headers['x-forwarded-host']; } catch { return false; } };
  function limit(key, max, ms) { const now = Date.now(), l = limits.get(key); if (!l || l.end < now) { limits.set(key, { n: 1, end: now + ms }); return; } if (++l.n > max) throw new Refusal('Too many tries. Wait a few minutes.', 429); }
  const stats = () => ({ online: Math.max([...players.values()].filter((p) => p.ws).length, [...seen.values()].filter((t) => Date.now() - t < 30000).length), bots: hub.bots ? NAMES.length : 0, feed: hub.feed, played: hub.played, staked: hub.demo, waiting: hub.queue.list.length, playing: [...players.values()].filter((p) => p.match && p.match.phase === 'live').length, now: Date.now(), seasonEnds: seasonEnds(Date.now()) });
  const body = (req) => new Promise((ok, no) => { let s = ''; req.on('data', (d) => { s += d; if (s.length > 4096) { no(new Refusal('Too much data.', 413)); req.destroy(); } }); req.on('end', () => { try { const v = JSON.parse(s || '{}'); ok(v && typeof v === 'object' ? v : {}); } catch { no(new Refusal('Bad request.')); } }); req.on('error', no); });

  chain.price = async () => (await sol.get('d'))?.price;
  // ---- http api ----
  // real visitors only: one entry per person seen in the last half minute
  const visit = (r) => { const anon = `${r.ip}|${r.req.headers['user-agent']}`; if (r.user) seen.delete(anon); seen.set(r.user ? `u${r.user.id}` : anon, Date.now()); };
  const walletOf = async (u) => (await db.all('select address from wallets where user_id = ?', [u.id]))[0]?.address ?? null;
  // a pet is as strong as the coin its owner's linked wallet holds. If Solana does not answer, it keeps the strength it had
  const strengthen = async (u, address) => { const a = address === undefined ? await walletOf(u) : address; if (!a) { u.power = 1; u.held = 0; return; } try { u.held = await chain.holding(a); u.power = powerOf(u.held, chain.cache?.supply ?? chain.start); } catch (e) { console.error('[holding]', e.message); } };
  const quick = (job, ms) => Promise.race([job, new Promise((r) => setTimeout(r, ms).unref())]);
  const mine = async (u) => { const wallet = await walletOf(u); if (wallet) await quick(strengthen(u, wallet), 2500); else { u.power = 1; u.held = 0; } return { ...publicUser(u), demo: await accounts.purse(u), wallet, held: u.held ?? 0 }; };
  const down = (e) => { console.error('[solana]', e.message); throw new Refusal('Solana did not answer. Try again in a minute.', 503); };
  const api = {
    'GET /api/me': async (r) => (visit(r), { user: r.user && await mine(r.user), match: !!(r.user && players.get(r.user.id)?.match), stats: stats() }),
    'GET /api/stats': async (r) => { visit(r); return stats(); },
    'POST /api/demo/refill': async (r) => { need(r); limit(`dr:${r.user.id}`, 6, 36e5); if (await accounts.purse(r.user) >= 100) throw new Refusal('You still have demo SOL to play with.'); await accounts.pay(r.user, 500 + Math.floor(Math.random() * 1500)); return { user: await mine(r.user) }; },
    'POST /api/guest': async (r) => { if (r.user) return { user: await mine(r.user) }; seen.delete(`${r.ip}|${r.req.headers['user-agent']}`); limit(`g:${r.ip}`, 60, 36e5); const u = await accounts.guest(); setCookie(r.req, r.res, await accounts.session(u)); return { user: await mine(u) }; },
    'POST /api/claim': async (r) => { need(r); limit(`c:${r.ip}`, 20, 36e5); await accounts.claim(r.user, r.body.name, r.body.pass); return { user: await mine(r.user) }; },
    'POST /api/signup': async (r) => { limit(`c:${r.ip}`, 20, 36e5); const u = await accounts.signup(r.user, r.body.name, r.body.pass); if (u !== r.user) { seen.delete(`${r.ip}|${r.req.headers['user-agent']}`); setCookie(r.req, r.res, await accounts.session(u)); } return { user: await mine(u) }; },
    'POST /api/login': async (r) => { limit(`l:${r.ip}`, 30, 9e5); limit(`n:${String(r.body.name).toLowerCase().slice(0, 40)}`, 10, 9e5); const u = await accounts.login(r.body.name, r.body.pass); setCookie(r.req, r.res, await accounts.session(u)); return { user: await mine(u) }; },
    'POST /api/logout': async (r) => { await accounts.logout(r.token); setCookie(r.req, r.res, null); if (r.user) players.get(r.user.id)?.ws?.close(4003); return {}; },
    'POST /api/equip': async (r) => { need(r); await accounts.equip(r.user, r.body.slot, r.body.id); return { user: await mine(r.user) }; },
    'GET /api/board': async (r) => ranking.board(r.q.get('b') ?? 'season', r.user, GAME_IDS),
    'GET /api/player': async (r) => { const u = await accounts.byName(r.q.get('name') ?? ''); if (!u) throw new Refusal('No player with that name.', 404); return { user: publicUser(u), ...(await ranking.profile(u)) }; },
    'GET /api/sol': async (r) => { const d = await sol.get(r.q.get('r') ?? 'd'); if (!d) throw new Refusal('The SOL price is not reachable right now.', 503); return d; },
    'GET /api/token': async () => chain.token(),
    // holders who linked their wallet here show up with their own name and pet
    'GET /api/arena': async (r) => { limit(`ar:${r.ip}`, 60, 6e4); const { pools, ok, ...a } = await chain.arena(), l = a.holders.map((h) => h.w); if (!l.length) return a; const known = new Map((await db.all(`select w.address, u.name, u.avatar from wallets w join users u on u.id = w.user_id where w.address in (${l.map(() => '?').join()})`, l)).map((k) => [k.address, k])); return { ...a, holders: a.holders.map((h) => { const k = known.get(h.w); return k ? { ...h, name: k.name, pet: k.avatar } : h; }) }; },
    'POST /api/wallet/nonce': async (r) => { need(r); limit(`wn:${r.user.id}`, 30, 36e5); const nonce = randomBytes(16).toString('hex'); nonces.set(r.user.id, { nonce, end: Date.now() + 3e5 }); return { nonce }; },
    'POST /api/wallet/link': async (r) => { need(r); const n = nonces.get(r.user.id); nonces.delete(r.user.id); const a = r.body.address; if (!n || n.end < Date.now()) throw new Refusal('That took too long. Try again.'); if (!isKey(a) || !signedBy(a, `Pawnch wants to link this wallet.\n\nWallet: ${a}\nCode: ${n.nonce}\n\nThis only proves the wallet is yours. It moves no money.`, r.body.sig)) throw new Refusal('The wallet signature did not match.'); await db.batch([['delete from wallets where address = ? or user_id = ?', [a, r.user.id]], ['insert into wallets (user_id, address, at) values (?, ?, ?)', [r.user.id, a, Date.now()]]]); chain.held.delete(a); await saves.touch(r.user); return { user: await mine(r.user) }; },
    'POST /api/wallet/unlink': async (r) => { need(r); await db.run('delete from wallets where user_id = ?', [r.user.id]); await saves.touch(r.user); return { user: await mine(r.user) }; },
    'GET /api/wallet/balance': async (r) => { need(r); limit(`wb:${r.user.id}`, 60, 6e5); const a = r.q.get('a'); if (!isKey(a)) throw new Refusal('Not a Solana address.'); try { return { lamports: (await chain.rpc('getBalance', [a])).value }; } catch (e) { down(e); } },
    'GET /api/wallet/blockhash': async (r) => { need(r); limit(`wh:${r.user.id}`, 30, 6e5); try { return { blockhash: (await chain.rpc('getLatestBlockhash', [{ commitment: 'confirmed' }])).value.blockhash }; } catch (e) { down(e); } },
    'POST /api/wallet/send': async (r) => { need(r); limit(`ws:${r.user.id}`, 20, 6e5); if (typeof r.body.tx !== 'string' || !/^[A-Za-z0-9+/=]{100,1700}$/.test(r.body.tx)) throw new Refusal('Bad transaction.'); try { return { sig: await chain.rpc('sendTransaction', [r.body.tx, { encoding: 'base64', preflightCommitment: 'confirmed' }]) }; } catch (e) { down(e); } },
    'GET /healthz': async () => ({ ok: true, storage: env.TURSO_DATABASE_URL ? 'database' : saves.key ? 'player saves' : 'this server only', key: saves.key ? createHash('sha256').update(`id${saves.key}`).digest('hex').slice(0, 8) : null }),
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
        const token = cookie(req), r = { req, res, token, q: url.searchParams, ip: ipOf(req), user: await who(req), body: req.method === 'POST' ? await body(req) : null };
        const out = await fn(r); if (out.user && saves.key && (!r.user || out.user.id === r.user.id || res.token)) { const own = accounts.live.get(out.user.id), t = res.token ?? token; if (own && 'demo' in out.user) out.save = await saves.seal(own, t); } res.writeHead(200, { 'content-type': TYPES['.webmanifest'].replace('manifest+', ''), 'cache-control': 'no-store' }); return res.end(JSON.stringify(out));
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
      let user = await who(req); if (!user && env.VERCEL && !env.TURSO_DATABASE_URL && cookie(req)) { limit(`g:${ipOf(req)}`, 60, 36e5); user = await accounts.guest(); console.warn('[ws] unknown player, no shared database: seated as a new guest'); } if (user) { await accounts.purse(user); await quick(strengthen(user), 2000); } if (!user) return raw.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
      const ws = accept(req, raw, head); if (!ws) return;
      let p = players.get(user.id);
      if (!p) { p = { user, ws: null, match: null, wants: null, send(m) { this.ws?.send(m); } }; players.set(user.id, p); }
      if (p.ws) { const old = p.ws; p.ws = null; hub.queue.remove(p); old.close(4001); if (p.match) p.match.drop(p.match.seat(p)); } // one seat per account: the newest tab wins
      p.token = cookie(req); p.ws = ws; accounts.live.set(user.id, p.user); let tokens = 90, last = Date.now();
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
  const news = setInterval(() => { if (!dirty) return; dirty = false; const s = stats(); for (const p of players.values()) p.send({ t: 'stats', ...s }); }, 1500);
  // while people are on the site, bots also play each other, so there is always a real match to follow
  const shows = new Set(), show = setInterval(() => { for (const m of shows) if (m.phase === 'over') shows.delete(m); if (!hub.bots || env.SHOWS === '0' || shows.size > 1 || ![...seen.values()].some((t) => Date.now() - t < 20000)) return; const g = ['pets', 'pets', 'pets', 'dots', 'cups', 'sea'][Math.floor(Math.random() * 6)], a = makeBot(1000); let b = makeBot(1000); while (b.user.name === a.user.name) b = makeBot(1000); a.stake = STAKES[Math.floor(Math.random() * 4)]; shows.add(new Match(hub, [a, b], g)); }, 4000); show.unref();
  beat.unref(); news.unref();

  if (port !== null) await new Promise((r) => server.listen(port, '0.0.0.0', r));
  const stop = async () => {
    if (closing) return; closing = true; clearInterval(beat); clearInterval(news); clearInterval(show); shows.forEach((m) => m.cancel('')); clearInterval(hub.queue.t);
    const live = new Set([...players.values()].map((p) => p.match).filter(Boolean)); await Promise.allSettled([...live].map((m) => m.settling));
    live.forEach((m) => { if (!m.settling) m.cancel('The server is restarting, so this match does not count.'); });
    for (const p of players.values()) p.ws?.close(1012); server.close(); server.closeAllConnections?.(); db.close();
  };
  return { server, port: server.address()?.port, stop, hub, players, db, kind: db.kind };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve(); console.log(`Pawnch is open on http://localhost:${s.port}  (${s.kind})`);
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => { await s.stop(); process.exit(0); });
}
