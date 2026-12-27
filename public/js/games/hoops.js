import { HOOP, hoopX } from '/shared/geometry.js';
import { C, Replay, camera, disc, text, flick, gauge } from '../stage.js';
import { drawTrail } from '../art.js';
import { drawCoin, drawSpark, sol, money } from '../sol.js';
const { Y, Z, R, BALL, BOARD_Z, BOARD_W, BOARD_Y0, BOARD_Y1, START, COOLDOWN } = HOOP;
export function mount(st, api) {
  let s = null, go = 0, fly = [], from = null, cur = null, ready = 0, past = [], swish = 0, count = 9; const pr = () => camera(st.w, st.h, { y: 1.55, z: -1.75, pitch: 0.06, fov: 1.16, cy: 0.6 });
  const live = () => s && api.now() >= go && api.now() < s.end;
  st.ptr = { down(p) { if (live()) from = cur = p; }, move(p) { cur = p; }, up(p) { if (!from) return; const f = flick(from, p, st.h); from = null; if (f === 'slow') return api.say('Quicker. Flick it in one motion', true); if (!f || !live() || performance.now() < ready) return; ready = performance.now() + COOLDOWN; past.push({ p: f.p }); if (past.length > 4) past.shift(); api.send('shoot', f); api.say(''); }, cancel() { from = null; } };
  function sphere(c, x, y, r, a) { disc(c, x, y, r, '#ff9d4d'); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.translate(x, y); c.rotate(a); c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, r * 0.08); c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke(); for (const k of [-1, 1]) { c.beginPath(); c.arc(k * r * 1.25, 0, r * 0.82, 0, 7); c.stroke(); } c.restore(); disc(c, x + r * 0.22, y + r * 0.28, r * 0.72, 'rgb(120 40 0 / .1)'); }
  st.draw = (c, w, h) => {
    if (!s) return; const P = pr(), now = api.now(), hx = hoopX((now - s.t0) / 1000), p2 = (x, y, z) => P(x, y, z).slice(0, 2);
    const poly = (pts, f, st2, lw) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(...p2(...q)) : c.moveTo(...p2(...q)))); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (st2) { c.strokeStyle = st2; c.lineWidth = lw; c.stroke(); } };
    // painted floor
    c.globalAlpha = 0.5; c.globalAlpha = 1; poly([[-1.1, 0, 0.6], [1.1, 0, 0.6], [1.1, 0, 4.1], [-1.1, 0, 4.1]], '#ffeaf3'); poly([[-1.1, 0, 0.6], [1.1, 0, 0.6], [1.1, 0, 4.1], [-1.1, 0, 4.1]], null, C.edge, 4); poly([[-4, 0, 4.1], [4, 0, 4.1], [4, 0, 4.1]], null, C.edge, 4); c.globalAlpha = 1;
    poly([[hx - 0.05, 0, 3.9], [hx + 0.05, 0, 3.9], [hx + 0.05, BOARD_Y0 + 0.3, 3.7], [hx - 0.05, BOARD_Y0 + 0.3, 3.7]], C.slab2);
    poly([[hx - BOARD_W, BOARD_Y0, BOARD_Z], [hx + BOARD_W, BOARD_Y0, BOARD_Z], [hx + BOARD_W, BOARD_Y1, BOARD_Z], [hx - BOARD_W, BOARD_Y1, BOARD_Z]], '#fff', C.me, 7); { const [x0, y0] = p2(hx - BOARD_W, BOARD_Y1, BOARD_Z), [x1, y1] = p2(hx + BOARD_W, BOARD_Y0, BOARD_Z), bw = x1 - x0, bh = y1 - y0, f = Math.max(10, bh * 0.15); drawCoin(c, x0 + f * 1.1, y0 + f * 1.05, f * 0.62, { turn: Math.cos(now / 500) }); if (sol.d) { text(c, money(sol.d.price), x0 + f * 2, y0 + f * 1.1, f, C.ink, { align: 'left' }); drawSpark(c, x0 + bw * 0.06, y0 + bh * 0.3, bw * 0.88, bh * 0.3, C.lime, 2.5); } else text(c, 'SOL', x0 + f * 2, y0 + f * 1.1, f, C.ink, { align: 'left' }); } poly([[hx - 0.22, Y + 0.08, BOARD_Z], [hx + 0.22, Y + 0.08, BOARD_Z], [hx + 0.22, Y + 0.45, BOARD_Z], [hx - 0.22, Y + 0.45, BOARD_Z]], null, C.vio, 4);
    const ring = (a0, a1, col, lw) => { c.beginPath(); for (let i = 0; i <= 20; i++) { const a = a0 + (a1 - a0) * i / 20, q = p2(hx + Math.cos(a) * R, Y, Z + Math.sin(a) * R); i ? c.lineTo(...q) : c.moveTo(...q); } c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
    const lw = 0.035 * P(hx, Y, Z)[2]; ring(0, Math.PI, '#d96a1f', lw);
    const list = fly.map((f) => ({ f, q: f.at(f.f(now)), foe: f.by !== api.seat })).filter((o) => !o.f.done(now) && !(o.f.f(now) > o.f.n / 2 && o.q[1] < 1.1)).sort((x, y) => y.foe - x.foe); fly = fly.filter((f) => now - f.t0 < f.ms + 200);
    const ball = (o) => { const [x, y, k] = P(...o.q), col = o.foe ? C.violet : C.lime, r = BALL * k; drawTrail(c, api.trail(o.f.by), o.f.tail(now, 12).map((q) => p2(...q)), col, r * 0.8); if (o.foe) { c.globalAlpha = 0.55; disc(c, x, y, r * 0.92, C.vio, C.violet, 2.5); c.globalAlpha = 1; } else sphere(c, x, y, r, now / 170); };
    for (const o of list) o.f.noise(now, o.foe ? 0.25 : 1);
    const under = (o) => o.f.f(now) > o.f.n * 0.35 && o.q[1] < Y + 0.05 && Math.hypot(o.q[0] - hx, o.q[2] - Z) < R * 1.5 || o.q[2] > Z + R;
    list.filter(under).forEach(ball);
    const net = swish && now - swish < 420 ? Math.sin((now - swish) / 420 * Math.PI) * 0.12 : 0; c.strokeStyle = 'rgb(34 48 92 / .45)'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6; c.beginPath(); c.moveTo(...p2(hx + Math.cos(a) * R, Y, Z + Math.sin(a) * R)); c.quadraticCurveTo(...p2(hx + Math.cos((a + b) / 2) * R * 0.8, Y - 0.22 - net, Z + Math.sin((a + b) / 2) * R * 0.8), ...p2(hx + Math.cos(b) * R * 0.6, Y - 0.4 - net, Z + Math.sin(b) * R * 0.6)); c.moveTo(...p2(hx + Math.cos(b) * R, Y, Z + Math.sin(b) * R)); c.quadraticCurveTo(...p2(hx + Math.cos((a + b) / 2) * R * 0.8, Y - 0.22 - net, Z + Math.sin((a + b) / 2) * R * 0.8), ...p2(hx + Math.cos(a) * R * 0.6, Y - 0.4 - net, Z + Math.sin(a) * R * 0.6)); c.stroke(); }
    ring(Math.PI, 2 * Math.PI, '#ff8a3d', lw); list.filter((o) => !under(o)).forEach(ball);
    const wait = clampReady(), r = Math.max(26, BALL * P(...START)[2] * 0.62), by = h - 78 + (1 - wait) * 90; let bx = w / 2, yy = by; // next ball
    if (from) { c.strokeStyle = C.lime; c.lineWidth = 3; c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(cur.x, cur.y); c.stroke(); bx += (cur.x - from.x) * 0.1; yy += (cur.y - from.y) * 0.1; } sphere(c, bx, yy, r, 0.4); const f = from && flick(from, { ...cur, t: from.t }, h); gauge(c, 24, h - 230, h - 40, past, f?.p);
    const left = Math.ceil((go - now) / 1000); if (left > 0) { text(c, left, w / 2, h * 0.52, 120); if (left !== count) { count = left; api.sfx('tick'); } } else if (count > 0 && count < 9) { count = 0; api.sfx('go'); api.shout('Go'); }
  };
  const clampReady = () => Math.max(0, Math.min(1, 1 - (ready - performance.now()) / COOLDOWN));
  const load = (n) => { s = n; go = n.over ? n.end - 12000 : n.t0; count = 9; api.score(n.pts); api.turn('both'); api.say(n.note || 'Flick the ball at the hoop', true); };
  return { sync: (n) => { if (n.t0) load(n); }, on(m) { if (m.e === 'tip') { load(m.s); go = m.go; } if (m.e === 'shot') { const r = new Replay(m, 3, 500); r.by = m.by; r.points = m.points; fly.push(r); if (m.by === api.seat) { api.sfx('whoosh'); if (past.length) past.at(-1).hit = m.points > 0; } } if (m.e === 'pts') { api.score(m.pts); if (m.points) { swish = api.now(); if (m.by === api.seat) { api.shout(m.points === 3 ? 'Swish +3' : '+2', m.by); api.sfx(m.points === 3 ? 'big' : 'good'); if (m.run > 2) api.say(`${m.run} in a row`, true); } } } }, end() {} };
}
