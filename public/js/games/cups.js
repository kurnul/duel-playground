import { CUPS } from '/shared/geometry.js';
import { C, Replay, camera, disc, text, flick, gauge } from '../stage.js';
import { drawTrail } from '../art.js';
import { drawCoin } from '../sol.js';
const { HALF, Z0, Z1, TOP, R, BASE, BALL, START } = CUPS;
export function mount(st, api) {
  let s = null, fly = null, from = null, cur = null, past = [], waiting = 0, splash = []; const pr = () => camera(st.w, st.h, { y: 1.02, z: -0.95, pitch: 0.3, fov: 1.36, cy: 0.42 });
  function info() { api.turn(s.turn); api.score(s.sunk); for (const q of [0, 1]) api.sub(q, `${s.racks[q].filter((c) => c[3]).length} cups to hit`); const me = s.turn === api.seat; api.say((s.note ? (me ? s.note : s.note.replace('Go again', 'They go again').replace('Clear the table to stay alive', 'They must clear the table')) + '. ' : '') + (me ? (s.balls === 2 ? 'Flick to throw' : 'One more throw') : 'Their throw'), me); }
  st.ptr = {
    down(p) { if (s?.turn === api.seat && !fly && performance.now() > waiting) { from = cur = p; } }, move(p) { cur = p; },
    up(p) { if (!from) return; const f = flick(from, p, st.h); from = null; if (f === 'slow') return api.say('Quicker. Flick it in one motion', true); if (!f || s.turn !== api.seat || fly) return; past.push({ p: f.p }); if (past.length > 4) past.shift(); waiting = performance.now() + 1200; api.send('throw', f); }, cancel() { from = null; },
  };
  st.draw = (c, w, h) => {
    if (!s) return; const P = pr(), now = api.now(), shooter = s.turn, me = shooter === api.seat, col = shooter === api.seat ? C.lime : C.violet, cup = shooter === api.seat ? ['#ff8fc3', '#d63e85', '#ff78b5'] : ['#6fc0ff', '#2778c4', '#57b1f7'];
    const quad = (pts, f) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...P(...p).slice(0, 2)) : c.moveTo(...P(...p).slice(0, 2)))); c.closePath(); c.fillStyle = f; c.fill(); };
    quad([[-HALF, 0, Z0], [HALF, 0, Z0], [HALF, 0, Z1], [-HALF, 0, Z1]], '#e6f4ff'); quad([[-HALF, 0, Z0], [HALF, 0, Z0], [HALF, -0.09, Z0], [-HALF, -0.09, Z0]], '#a9d4fb');
    { const m = P(0, 0, 1.15), e = P(0, 0, 1.15 + 0.2)[1] - P(0, 0, 1.15 - 0.2)[1]; c.save(); c.translate(m[0], m[1]); c.scale(1, Math.abs(e) / (0.4 * m[2])); drawCoin(c, 0, 0, 0.2 * m[2], { alpha: 0.55 }); c.restore(); } c.strokeStyle = C.edge; const ln = (a, b, lw) => { c.lineWidth = lw; c.beginPath(); c.moveTo(...P(...a).slice(0, 2)); c.lineTo(...P(...b).slice(0, 2)); c.stroke(); };
    c.globalAlpha = 0.85; ln([-HALF, 0, Z0], [-HALF, 0, Z1], 3); ln([HALF, 0, Z0], [HALF, 0, Z1], 3); ln([-HALF, 0, Z1], [HALF, 0, Z1], 3); ln([-HALF, 0, Z0], [HALF, 0, Z0], 4); c.globalAlpha = 0.35; ln([0, 0, Z0], [0, 0, Z1], 2); ln([-HALF, 0, (Z0 + Z1) / 2], [HALF, 0, (Z0 + Z1) / 2], 2); c.globalAlpha = 1;
    const cups = s.racks[shooter].filter((k) => k[3]).sort((a, b) => b[2] - a[2]); let ball = null, tail = [];
    if (fly) { fly.noise(now); ball = fly.at(fly.f(now)); tail = fly.tail(now, 14); if (fly.hit !== null && fly.done(now) && !fly.sp) { fly.sp = 1; const k = s.racks[shooter].find((q) => q[0] === fly.hit); if (k) splash.push({ x: k[1], z: k[2], t: now }); api.shout(me ? 'In!' : 'In', shooter); if (me) api.sfx('good'); } }
    if (ball) { const a = P(ball[0], 0.002, ball[2]); if (ball[2] < Z1 && ball[2] > Z0 && Math.abs(ball[0]) < HALF) { c.save(); c.translate(a[0], a[1]); c.scale(1, 0.4); disc(c, 0, 0, BALL * a[2] * 1.1, 'rgb(34 48 92 / .25)'); c.restore(); } }
    const drawBall = () => { if (!ball || (fly.hit !== null && fly.done(now))) return; drawTrail(c, api.trail(shooter), tail.map((q) => P(...q).slice(0, 2)), col, BALL * P(...ball)[2]); const [x, y, k] = P(...ball); disc(c, x, y, BALL * k, C.sun, '#e0ab00', 2); disc(c, x + BALL * k * 0.25, y + BALL * k * 0.3, BALL * k * 0.62, 'rgb(0 0 0 / .1)'); };
    let done = false;
    for (const [id, x, z] of cups) {
      if (ball && !done && ball[2] > z) { drawBall(); done = true; } const a = P(x, TOP, z), b = P(x, 0, z), r = R * a[2], q = BASE * b[2], e = 0.36;
      c.save(); c.translate(b[0], b[1]); c.scale(1, 0.36); disc(c, 0, 0, q * 1.25, 'rgb(34 48 92 / .16)'); c.restore();
      c.beginPath(); c.ellipse(b[0], b[1], q, q * e, 0, 0, Math.PI); c.lineTo(a[0] - r, a[1]); c.ellipse(a[0], a[1], r, r * e, 0, Math.PI, 0, true); c.closePath(); c.fillStyle = cup[0]; c.fill();
      c.beginPath(); c.moveTo(a[0] + r * 0.45, a[1] + r * 0.32); c.lineTo(a[0] + r, a[1]); c.lineTo(b[0] + q, b[1]); c.lineTo(b[0] + q * 0.45, b[1] + q * 0.32); c.fillStyle = cup[2]; c.fill();
      c.beginPath(); c.ellipse(a[0], a[1], r, r * e, 0, 0, 7); c.fillStyle = cup[1]; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, r * 0.11); c.stroke(); drawCoin(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + r * 0.2, q * 0.62, { turn: Math.cos(now / 700 + id) });
    }
    if (ball && !done) drawBall();
    splash = splash.filter((q) => now - q.t < 500); for (const q of splash) { const t = (now - q.t) / 500; for (let i = 0; i < 9; i++) { const a = i * 0.7, p = P(q.x + Math.cos(a) * 0.09 * t * 2, TOP + 0.3 * t - 0.45 * t * t, q.z + Math.sin(a) * 0.08 * t); c.globalAlpha = 1 - t; disc(c, p[0], p[1], 5 * (1 - t) + 1, C.sun); } c.globalAlpha = 1; }
    if (!fly && me) { // the ball in hand
      const k = P(...START), base = h - 74, x = w / 2, r = Math.max(17, BALL * k[2]); for (let i = 1; i < s.balls; i++) disc(c, x + r * 2.8 * i, base + 10, r * 0.7, C.sun, '#e0ab00', 2); let bx = x, by = base;
      if (from) { c.strokeStyle = C.lime; c.lineWidth = 3; c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(cur.x, cur.y); c.stroke(); bx += (cur.x - from.x) * 0.12; by += (cur.y - from.y) * 0.12; } disc(c, bx, by, r, C.sun, '#e0ab00', 3); disc(c, bx + r * 0.2, by + r * 0.25, r * 0.6, 'rgb(0 0 0 / .08)'); if (!from) { c.strokeStyle = C.lime; c.lineWidth = 4; c.lineCap = 'round'; const u = 30 + 6 * Math.sin(now / 220); c.beginPath(); c.moveTo(x - 9, by - u + 9); c.lineTo(x, by - u); c.lineTo(x + 9, by - u + 9); c.stroke(); }
      const f = from && flick(from, { ...cur, t: from.t }, h); gauge(c, 24, h - 230, h - 40, past, f?.p);
    }
  };
  return {
    sync(n) { s = n; fly = null; info(); },
    on(m) { if (m.e === 'turn') { const mine = m.s.turn === api.seat; if (mine && (s?.turn !== m.s.turn || /again/.test(m.s.note))) api.sfx('turn'); if (s && s.turn !== m.s.turn) past = []; s = m.s; fly = null; waiting = 0; info(); } if (m.e === 'throw') { fly = new Replay(m, 3, 1000); fly.hit = m.hit; api.sfx('whoosh'); api.say(''); if (m.by === api.seat && past.length) past.at(-1).hit = m.hit !== null; } }, end() {},
  };
}
