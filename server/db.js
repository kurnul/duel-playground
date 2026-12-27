// Storage. A local SQLite file by default, or a hosted Turso database when TURSO_DATABASE_URL is set.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = [
  `create table if not exists users (id integer primary key, name text not null, name_key text not null unique, pass text, guest integer not null default 1, created integer not null, seen integer not null,
    xp integer not null default 0, mmr integer not null default 1000, peak_mmr integer not null default 1000, wins integer not null default 0, losses integer not null default 0, draws integer not null default 0,
    streak integer not null default 0, best_streak integer not null default 0, avatar text not null default 'bolt', card text not null default 'court', trail text not null default 'none')`,
  `create table if not exists sessions (token text primary key, user_id integer not null, created integer not null)`,
  `create table if not exists game_stats (user_id integer not null, game text not null, mmr integer not null default 1000, wins integer not null default 0, losses integer not null default 0, draws integer not null default 0, primary key (user_id, game))`,
  `create table if not exists season_stats (season text not null, user_id integer not null, points integer not null default 0, wins integer not null default 0, losses integer not null default 0, primary key (season, user_id))`,
  `create table if not exists matches (id text primary key, game text not null, season text not null, a integer not null, b integer not null, sa integer not null, sb integer not null, winner integer not null, reason text not null, da integer not null, db integer not null, secs integer not null, at integer not null)`,
  `create index if not exists m_a on matches (a, at)`, `create index if not exists m_b on matches (b, at)`,
  `create table if not exists wallets (user_id integer primary key, address text not null unique, at integer not null)`,
  `create table if not exists demo (user_id integer primary key, amount integer not null, won integer not null default 0)`,
  `create table if not exists saves (user_id integer primary key, rev integer not null)`,
  `create index if not exists u_mmr on users (mmr desc)`, `create index if not exists s_pts on season_stats (season, points desc)`, `create index if not exists g_mmr on game_stats (game, mmr desc)`,
];

function local(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file); db.exec('pragma journal_mode = wal; pragma synchronous = normal; pragma busy_timeout = 4000');
  const cache = new Map(), st = (sql) => cache.get(sql) ?? cache.set(sql, db.prepare(sql)).get(sql);
  return {
    kind: `SQLite file ${file}`,
    async all(sql, args = []) { return st(sql).all(...args).map((r) => ({ ...r })); },
    async run(sql, args = []) { st(sql).run(...args); },
    async batch(list) { db.exec('begin immediate'); try { for (const [sql, args = []] of list) st(sql).run(...args); db.exec('commit'); } catch (e) { db.exec('rollback'); throw e; } },
    close() { db.close(); },
  };
}
function turso(url, token) {
  const end = url.replace(/^libsql:/, 'https:').replace(/\/$/, '') + '/v2/pipeline';
  const val = (v) => (v == null ? { type: 'null' } : typeof v === 'number' ? (Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v }) : { type: 'text', value: String(v) });
  const un = (c) => (c.type === 'integer' ? Number(c.value) : c.type === 'null' ? null : c.value);
  const stmt = ([sql, args = []]) => ({ sql, args: args.map(val) });
  async function send(request) {
    const r = await fetch(end, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ requests: [request, { type: 'close' }] }), signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`Turso answered ${r.status}`);
    const x = (await r.json()).results[0]; if (x.type !== 'ok') throw new Error(x.error?.message ?? 'Turso error');
    return x.response.result;
  }
  const all = async (sql, args) => { const r = await send({ type: 'execute', stmt: stmt([sql, args]) }); return r.rows.map((row) => Object.fromEntries(row.map((c, i) => [r.cols[i].name, un(c)]))); };
  return {
    kind: 'Turso', all, run: all, close() {},
    async batch(list) {
      const steps = [{ stmt: { sql: 'begin immediate' } }, ...list.map((q, i) => ({ condition: { type: 'ok', step: i }, stmt: stmt(q) }))];
      steps.push({ condition: { type: 'ok', step: list.length }, stmt: { sql: 'commit' } }, { condition: { type: 'not', cond: { type: 'ok', step: list.length + 1 } }, stmt: { sql: 'rollback' } });
      const r = await send({ type: 'batch', batch: { steps } }), bad = r.step_errors.slice(0, list.length + 2).find(Boolean);
      if (bad) throw new Error(bad.message);
    },
  };
}
export async function openDb(env = process.env) {
  const db = env.TURSO_DATABASE_URL ? turso(env.TURSO_DATABASE_URL, env.TURSO_AUTH_TOKEN) : local(env.DB_FILE ?? './var/duel.db');
  await db.batch(SCHEMA.map((s) => [s]));
  // matches against a bot have no second user row, so the bot's name and face are kept with the match
  for (const c of ['bot_name', 'bot_avatar']) try { await db.run(`alter table matches add column ${c} text`); } catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
  return db;
}
