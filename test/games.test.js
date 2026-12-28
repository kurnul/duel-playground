// Plays every game from matchmaking to result over real sockets.
import test from 'node:test'; import assert from 'node:assert/strict';
import { serve } from '../server/index.js'; import { pair, begin, sleep } from './client.js';
import { POOL } from '../shared/geometry.js'; import { COURSES } from '../shared/courses.js'; import { solve } from '../server/games/words.js';
process.env.DB_FILE = ':memory:';
let s; test.before(async () => { s = await serve({ port: 0 }); }); test.after(() => s.stop());
const on = (c, f) => c.handlers.push((m) => m.t === 'g' && f(m));

const PLAY = {
  pets(c) { on(c, async (m) => { if (m.e !== 'round') return; assert.equal(m.s.mine, null); await sleep(30); c.g('move', { m: 'nonsense' }); if (m.s.stars[c.seat] < 3) c.g('move', { m: 'mega' }); c.g('move', { m: m.s.stars[c.seat] >= 3 ? 'mega' : ['pounce', 'treat', 'pounce'][m.s.round % 3] }); }); },
  pool(c) { on(c, async (m) => { if (m.e !== 'turn' || m.s.turn !== c.seat) return; const cue = m.s.balls[0], g = m.s.groups[c.seat], pick = m.s.balls.filter((b) => b[3] && b[0] && (g === 's' ? b[0] < 8 : g === 't' ? b[0] > 8 : b[0] !== 8)), t = pick[Math.floor(Math.random() * pick.length)] ?? m.s.balls[8];
    if (m.s.hand && m.s.breaking) c.g('place', { x: 40, y: POOL.H / 2 }); await sleep(60); c.g('shoot', { a: Math.atan2(t[2] - cue[2], t[1] - cue[1]), p: 0.75, sx: 0, sy: 0 }); }); },
  cups(c) { on(c, async (m) => { if (m.e === 'turn' && m.s.turn === c.seat) { await sleep(50); c.g('throw', { a: (Math.random() - 0.5) * 0.5, p: 0.3 + Math.random() * 0.45 }); } }); },
  darts(c) { on(c, async (m) => { if (m.e === 'turn' && m.s.turn === c.seat) { c.g('hold'); await sleep(900); const r = m.s.rem[c.seat]; c.g('throw', { x: r < 60 ? Math.random() * 200 - 100 : 0, y: r < 60 ? Math.random() * 200 - 100 : 0, h: 900 }); } }); },
  golf(c) { let hole, at; const go = async (d) => { const h = hole; await sleep(d); if (h !== hole) return; const k = COURSES[hole.course].cup; c.g('putt', { a: Math.atan2(k[1] - at[1], k[0] - at[0]) + (Math.random() - 0.5) * 0.9, p: 0.35 + Math.random() * 0.5 }); };
    on(c, (m) => { if (m.e === 'hole') { hole = m.s; at = m.s.p[c.seat].at; go(900 + Math.random() * 300); } if (m.e === 'putt' && m.by === c.seat && !m.done) { if (m.result === 'rest') at = m.path.slice(-2).map((v) => v / 50); go(m.ms + 200); } }); },
  hoops(c) { on(c, async (m) => { if (m.e !== 'tip') return; await sleep(m.go - Date.now() + 20); while (Date.now() < m.s.end) { c.g('shoot', { a: (Math.random() - 0.5) * 0.3, p: 0.42 + Math.random() * 0.25 }); await sleep(720); } }); },
  words(c) { on(c, async (m) => { if (m.e === 'go') { await sleep(m.go - Date.now() + 5); c.g('board'); } if (m.e !== 'board') return; const all = [...solve(m.board)].slice(0, 40).sort(() => Math.random() - 0.5);
    for (const w of all) { const p = route(m.board, w); c.g('word', { path: p }); await sleep(420); } }); },
  sea(c) { const left = Array.from({ length: 64 }, (_, i) => i).sort(() => Math.random() - 0.5); on(c, async (m) => { if (m.e === 'place') c.g('fleet', { ships: m.s.fleet, ready: true }); if (m.e === 'state' && m.s.phase === 'fire' && m.s.turn === c.seat) { await sleep(20); c.g('fire', { c: left.pop() }); } }); },
  dots(c) { on(c, async (m) => { if (m.e === 'turn' && m.s.turn === c.seat) { await sleep(20); const f = m.s.lines.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0); c.g('line', { i: f[Math.floor(Math.random() * f.length)] }); } }); },
};
function route(b, w) { const go = (p) => { if (p.length === w.length) return p; const l = p.at(-1); for (let i = 0; i < 16; i++) if (b[i] === w[p.length] && !p.includes(i) && (l === undefined || (Math.abs((l % 4) - (i % 4)) < 2 && Math.abs((l >> 2) - (i >> 2)) < 2))) { const r = go([...p, i]); if (r) return r; } return null; }; return go([]); }

test('every game plays through to a result', { concurrency: 8, timeout: 480000 }, async (t) => {
  await Promise.all(Object.keys(PLAY).map((game) => t.test(game, async () => {
    const two = await pair(s.port, game); two.forEach((c) => PLAY[game](c)); const over = two.map((c) => c.next('over', 460000, `${game} to finish`));
    await begin(two); const t0 = Date.now(), [a, b] = await Promise.all(over);
    assert.deepEqual(a.score, b.score); assert.equal(a.winner, b.winner); assert.equal(a.forfeit, null);
    if (a.winner !== null) { const w = two[a.winner === two[0].seat ? 0 : 1] === two[0] ? a : b, l = w === a ? b : a; assert.ok(w.gain.mmr[1] > w.gain.mmr[0]); assert.ok(l.gain.mmr[1] < l.gain.mmr[0]); assert.ok(w.gain.points > l.gain.points); }
    console.log(game.padEnd(6), `${((Date.now() - t0) / 1000).toFixed(0)}s`.padStart(5), a.score.join('-'), a.reason, `points ${a.gain.points}/${b.gain.points}`);
  })));
});
