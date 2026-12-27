// Two servers that share nothing, like two Vercel instances. A player's demo SOL and rank must follow them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { serve } from '../server/index.js'; import { Client, sleep } from './client.js';
const env = { ...process.env, DB_FILE: ':memory:', SAVE_SECRET: 'k'.repeat(64) }; let A, B; test.before(async () => { [A, B] = await Promise.all([serve({ port: 0, env }), serve({ port: 0, env })]); }); test.after(async () => { await A.stop(); await B.stop(); });
const me = async (port, cookie) => { const base = `http://localhost:${port}`, r = await fetch(`${base}/api/me`, { headers: { cookie } }); return r.json(); };
async function play(s, c, stake, win) { // one wagered match against a bot, decided on the spot
  const f = c.next('found', 16000); c.send('queue', { games: ['dots'], stake }); const m = (await f).m, st = c.next('start'); c.send('ready', { id: m.id }); await st; const o = c.next('over'), P = [...s.players.values()].find((p) => p.user.name === c.user.name).match; if (win === null) P.finish(null, 'Draw'); else P.finish(win ? m.seat : 1 - m.seat, 'test'); return o;
}
test('win gains the wager, loss costs it, on whichever server the player lands', { timeout: 150000 }, async () => {
  const c = await Client.make(A.port), had = c.user.demo, dp = c.cookie, at = (s, save) => { c.port = s.port; c.base = `http://localhost:${s.port}`; c.cookie = `${dp}; dps=${save}`; return c.connect(); };
  let r = await play(A, c, 50, false); assert.equal(r.demo, -50); assert.equal(r.purse, had - 50); const r1 = r.me.mmr; assert.ok(r1 < 1000);
  c.ws.close(); await at(B, r.save); const u = (await me(B.port, c.cookie)).user; assert.equal(u.demo, had - 50, 'the balance follows'); assert.equal(u.mmr, r1); assert.equal(u.name, c.user.name); assert.equal(u.losses, 1);
  r = await play(B, c, 100, true); assert.equal(r.demo, 100); assert.equal(r.purse, had + 50); assert.ok(r.me.mmr > r1);
  r = await play(B, c, 100, true); assert.equal(r.purse, had + 150); const best = r.me.mmr;
  c.ws.close(); await sleep(60); await at(A, r.save); const v = (await me(A.port, c.cookie)).user; assert.equal(v.demo, had + 150, 'the first server catches up'); assert.equal(v.mmr, best); assert.equal(v.wins, 2);
  r = await play(A, c, 10, null); assert.equal(r.demo, 0); assert.equal(r.purse, had + 150);
  const old = r.save; r = await play(A, c, 100, false); assert.equal(r.purse, had + 50); assert.equal((await me(A.port, `${dp}; dps=${old}`)).user.demo, had + 50, 'an older copy cannot undo a loss');
  const board = await (await fetch(`${c.base}/api/board?b=global`)).json(); assert.equal(board.rows[0].name, c.user.name); const prof = await (await fetch(`${c.base}/api/player?name=${c.user.name}`)).json(); assert.ok(prof.matches.length >= 2); assert.ok(prof.matches[0].foe); c.ws.close();
});
test('a save cannot be edited or used by someone else', async () => {
  const c = await Client.make(A.port), d = await me(A.port, c.cookie), [b, m] = d.save.split('.'), x = JSON.parse(Buffer.from(b, 'base64url')); x.d = 9999999; const fake = `${Buffer.from(JSON.stringify(x)).toString('base64url')}.${m}`;
  assert.equal((await me(B.port, `${c.cookie}; dps=${fake}`)).user, null); assert.equal((await me(B.port, `dp=someoneelse; dps=${d.save}`)).user, null); const ten = await Promise.all(Array.from({ length: 10 }, () => me(B.port, `${c.cookie}; dps=${d.save}`))); assert.equal(new Set(ten.map((t) => t.user.id)).size, 1, 'ten requests at once make one player'); assert.equal(ten[0].user.demo, d.user.demo); c.ws.close();
});
