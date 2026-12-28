// Without a shared database, each Vercel instance only knows the players it has met. So every player carries a signed copy of their own
// progress (cookie "dps"), and whichever instance they land on picks up from there. It cannot be edited, and it only works with their own session.
import { createHmac, timingSafeEqual, createHash } from 'node:crypto'; import { readFileSync } from 'node:fs';
import { GAME_IDS, SETS, seasonId } from '../shared/catalog.js'; import { guestName } from './accounts.js';
const COLS = ['xp', 'mmr', 'peak_mmr', 'wins', 'losses', 'draws', 'streak', 'best_streak', 'avatar', 'card', 'trail', 'created', 'guest'], hash = (t) => createHash('sha256').update(t).digest('hex');
export class Saves {
  constructor(db, accounts, env) { let key = env.SAVE_SECRET; if (!key && env.VERCEL) try { key = readFileSync(new URL('../data/save-key.txt', import.meta.url), 'utf8').trim(); } catch { console.error('[saves] no key was built, so progress cannot follow players'); } this.key = env.TURSO_DATABASE_URL ? null : key || null; this.db = db; this.accounts = accounts; this.busy = new Map(); }
  mac(s) { return createHmac('sha256', this.key).update(s).digest('base64url'); }
  async touch(u) { if (!this.key || u.bot) return; u.rev = Math.max(Date.now(), (u.rev ?? 0) + 1); await this.db.run('insert into saves (user_id, rev) values (?, ?) on conflict (user_id) do update set rev = excluded.rev', [u.id, u.rev]); }
  async rev(u) { return (u.rev ??= (await this.db.all('select rev from saves where user_id = ?', [u.id]))[0]?.rev ?? 0); }
  async seal(u, token) {
    if (!this.key || !token || u.bot) return undefined; const season = seasonId(Date.now());
    const [games, [s], [w]] = await Promise.all([this.db.all('select game, mmr, wins, losses, draws from game_stats where user_id = ?', [u.id]), this.db.all('select points, wins, losses from season_stats where season = ? and user_id = ?', [season, u.id]), this.db.all('select address from wallets where user_id = ?', [u.id])]);
    const b = Buffer.from(JSON.stringify({ t: hash(token).slice(0, 32), r: await this.rev(u), n: u.name, d: u.demo ?? null, u: COLS.map((c) => u[c]), g: games.map((g) => [GAME_IDS.indexOf(g.game), g.mmr, g.wins, g.losses, g.draws]), s: s ? [season, s.points, s.wins, s.losses] : null, w: w?.address ?? null })).toString('base64url'); return `${b}.${this.mac(b)}`;
  }
  open(text, token) {
    if (!this.key || !text || !token || text.length > 4000) return null; const [b, m, x] = text.split('.'); if (!m || x) return null;
    const want = Buffer.from(this.mac(b)), got = Buffer.from(m); if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
    try { const s = JSON.parse(Buffer.from(b, 'base64url')); return s.t === hash(token).slice(0, 32) ? s : null; } catch { return null; }
  }
  // who is this? "inMatch" players are left alone: the instance running their match has the last word
  async who(token, text, inMatch = () => false) {
    const u = await this.accounts.byToken(token), s = this.open(text, token); if (!s) return u;
    if (u) { if (s.r > await this.rev(u) && !inMatch(u)) await this.apply(u, s); return u; }
    const k = hash(token); if (!this.busy.has(k)) this.busy.set(k, this.restore(s, k).finally(() => this.busy.delete(k))); return this.busy.get(k);
  }
  async restore(s, k) {
    let row; for (const name of [s.n, guestName(true), guestName(true)]) { [row] = await this.db.all('insert into users (name, name_key, created, seen) values (?, ?, ?, ?) on conflict (name_key) do nothing returning *', [name, name.toLowerCase(), Date.now(), Date.now()]); if (row) break; } if (!row) return null;
    const u = this.accounts.keep(row); await this.apply(u, s); await this.db.run('insert into sessions (token, user_id, created) values (?, ?, ?) on conflict (token) do nothing', [k, u.id, Date.now()]); return u;
  }
  async apply(u, s) {
    COLS.forEach((c, i) => { u[c] = s.u[i]; }); for (const k of Object.keys(SETS)) if (!SETS[k].some((x) => x.id === u[k])) u[k] = SETS[k][0].id; u.rev = s.r; if (s.d !== null) u.demo = s.d;
    const w = [[`update users set ${COLS.map((c) => `${c} = ?`).join(', ')} where id = ?`, [...COLS.map((c) => u[c]), u.id]], ['insert into saves (user_id, rev) values (?, ?) on conflict (user_id) do update set rev = excluded.rev', [u.id, s.r]]];
    if (s.d !== null) w.push(['insert into demo (user_id, amount) values (?, ?) on conflict (user_id) do update set amount = excluded.amount', [u.id, s.d]]);
    for (const [g, ...v] of s.g) if (GAME_IDS[g]) w.push(['insert into game_stats (user_id, game, mmr, wins, losses, draws) values (?,?,?,?,?,?) on conflict (user_id, game) do update set mmr=excluded.mmr, wins=excluded.wins, losses=excluded.losses, draws=excluded.draws', [u.id, GAME_IDS[g], ...v]]);
    if (s.s) w.push(['insert into season_stats (season, user_id, points, wins, losses) values (?,?,?,?,?) on conflict (season, user_id) do update set points=excluded.points, wins=excluded.wins, losses=excluded.losses', [s.s[0], u.id, ...s.s.slice(1)]]);
    if (s.w !== undefined) { w.push(['delete from wallets where user_id = ? or address = ?', [u.id, s.w ?? '']]); if (s.w) w.push(['insert into wallets (user_id, address, at) values (?, ?, ?)', [u.id, s.w, Date.now()]]); } // the linked wallet travels too, since it makes the pet stronger
    await this.db.batch(w);
  }
}
