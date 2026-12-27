import { BOARD, dartScore, sway } from '/shared/geometry.js';
import { C, text, disc, clamp } from '../stage.js';
import { drawCoin } from '../sol.js';
export function mount(st, api) {
  let s = null, hold = null, foe = null, fly = null, L, sent = 0, face = null;
  function layout() { const r = Math.min(st.w * 0.47, (st.h - 170) / 2.35), cx = st.w / 2, cy = 52 + r * 1.12 + Math.max(0, (st.h - 170 - r * 2.35) / 3); L = { k: r / 200, r, cx, cy }; paint(); } st.resized = layout;
  const at = (x, y) => [L.cx + x * L.k, L.cy - y * L.k];
  function paint() { // the board is drawn once
    const c = document.createElement('canvas'), n = Math.ceil(L.r * 2.3 * st.d); c.width = c.height = n; const g = c.getContext('2d'); g.scale(st.d, st.d); g.translate(n / st.d / 2, n / st.d / 2); const k = L.k; disc(g, 0, 0, 214 * k, '#ffe3ef'); disc(g, 0, 0, 210 * k, null, '#ffb3d6', 8 * k);
    for (let i = 0; i < 20; i++) { const a = (i * 18 - 99) * Math.PI / 180, b = a + Math.PI / 10, w = (r0, r1, f) => { g.beginPath(); g.arc(0, 0, r1 * k, a, b); g.arc(0, 0, r0 * k, b, a, true); g.closePath(); g.fillStyle = f; g.fill(); }; w(0, BOARD.D1, i % 2 ? '#ffffff' : '#d3eaff'); w(BOARD.T0, BOARD.T1, i % 2 ? '#5bb5fb' : '#ff8fc3'); w(BOARD.D0, BOARD.D1, i % 2 ? '#5bb5fb' : '#ff8fc3'); const m = (a + b) / 2; text(g, BOARD.ORDER[i], Math.cos(m) * 193 * k, Math.sin(m) * 193 * k, 23 * k); }
    g.strokeStyle = '#b9c9e2'; g.lineWidth = 1; for (let i = 0; i < 20; i++) { const a = (i * 18 - 99) * Math.PI / 180; g.beginPath(); g.moveTo(Math.cos(a) * BOARD.OUTER * k, Math.sin(a) * BOARD.OUTER * k); g.lineTo(Math.cos(a) * BOARD.D1 * k, Math.sin(a) * BOARD.D1 * k); g.stroke(); } for (const r of [BOARD.T0, BOARD.T1, BOARD.D0, BOARD.D1]) disc(g, 0, 0, r * k, null, '#b9c9e2', 1); drawCoin(g, 0, 0, BOARD.OUTER * k); disc(g, 0, 0, BOARD.BULL * k, null, '#fff', 1.5); face = c;
  }
  layout();
  const mine = () => s && s.turn === api.seat && !fly && !hold?.sent;
  const aimAt = (p) => { const up = p.touch ? 74 : 0; return [clamp((p.x - L.cx) / L.k, -225, 225), clamp((L.cy - p.y + up) / L.k, -225, 225)]; };
  st.ptr = {
    down(p) { if (!mine()) return; hold = { t: performance.now(), a: aimAt(p) }; api.send('hold'); api.sfx('tap'); api.say('Let go when it is steady', true); },
    move(p) { if (!hold || hold.sent) return; hold.a = aimAt(p); const n = performance.now(); if (n - sent > 90) { sent = n; api.send('aim', { x: hold.a[0], y: hold.a[1] }); } },
    up(p) { if (!hold || hold.sent) return; const h = performance.now() - hold.t; if (h < 160) { hold = null; return api.say('Hold to aim, then let go', true); } hold.h = h; hold.sent = true; api.send('throw', { x: hold.a[0], y: hold.a[1], h }); }, cancel() { hold = null; },
  };
  function dart(c, x, y, k, col) { const [a, b] = at(x, y); c.save(); c.translate(a, b); c.rotate(0.5); c.scale(k, k); c.strokeStyle = C.chalk; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 14); c.stroke(); c.fillStyle = C.ink; c.fillRect(-3.500, 12, 7, 24); c.fillStyle = col; c.beginPath(); c.moveTo(0, 32); c.lineTo(11, 48); c.lineTo(11, 62); c.lineTo(0, 54); c.lineTo(-11, 62); c.lineTo(-11, 48); c.fill(); c.restore(); }
  function reticle(c, x, y, col) { const [a, b] = at(x, y), r = 15; disc(c, a, b, r, null, '#fff', 7); disc(c, a, b, r, null, col, 3); c.strokeStyle = col; c.lineWidth = 2.5; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.beginPath(); c.moveTo(a + u * 6, b + v * 6); c.lineTo(a + u * 22, b + v * 22); c.stroke(); } disc(c, a, b, 2.5, col); }
  st.draw = (c, w, h) => {
    if (!s) return; const now = api.now(), col = s.turn === api.seat ? C.lime : C.violet, n = face.width / st.d; c.drawImage(face, L.cx - n / 2, L.cy - n / 2, n, n);
    const sz = clamp(L.k, 0.7, 1.3), landed = s.darts; landed.forEach((d) => dart(c, d.x, d.y, sz, col));
    if (fly) { const t = clamp((now - fly.t0) / 170, 0, 1); if (t < 1) { const e = 1 - t; dart(c, fly.d.x + e * 40, fly.d.y - e * 260, sz * (1 + e * 2.4), fly.by === api.seat ? C.lime : C.violet); } else { if (!fly.hit) { fly.hit = 1; s.darts = [...landed, fly.d]; s.rem = fly.rem; api.sfx('thunk'); marks(); api.shout(fly.bust ? 'Bust' : fly.d.points ? fly.d.label.replace('Triple', 'T').replace('Double', 'D').replace(/([TD]) /, '$1') : 'Miss', fly.by); if (fly.by === api.seat) api.sfx(fly.bust ? 'bad' : fly.d.points >= 40 ? 'big' : fly.d.points ? 'good' : 'bad'); } } }
    if (hold && !fly) { const [dx, dy] = sway(s.seed, hold.h ?? performance.now() - hold.t); reticle(c, hold.a[0] + dx, hold.a[1] + dy, C.lime); }
    else if (foe && s.turn !== api.seat && !fly) { const [dx, dy] = sway(s.seed, performance.now() - foe.t); reticle(c, foe.x + dx, foe.y + dy, C.violet); }
    // remaining, and this turn's darts
    const y = Math.min(h - 62, L.cy + L.r * 1.12 + 46), dx = Math.min(120, w * 0.2); text(c, s.rem[s.turn], w / 2 - dx * 1.55, y, 46, col); text(c, 'to go', w / 2 - dx * 1.55, y + 33, 14, C.dim, { font: '"DM Sans"', weight: 600 });
    for (let i = 0; i < 3; i++) { const d = s.darts[i], x = w / 2 + (i - 0.35) * dx * 0.95; if (d) { text(c, d.points, x, y, 28); text(c, d.label.replace(/^\d+$/, 'Single'), x, y + 28, 12.5, C.dim, { font: '"DM Sans"', weight: 600 }); } else { c.strokeStyle = C.slab2; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x + 12, y); c.stroke(); } }
  };
  function marks() { api.score(s.rem); api.sub(0, `Round ${s.round} of ${s.rounds}`); api.sub(1, `Round ${s.round} of ${s.rounds}`); }
  function info() { api.turn(s.turn); marks(); const me = s.turn === api.seat, r = s.rem[s.turn]; api.say((s.note ? s.note + '. ' : '') + (me ? (r <= 60 ? `Hit exactly ${r} to win` : 'Hold to aim') : 'Their throw'), me); }
  return { sync(n) { s = n; hold = fly = foe = null; info(); }, on(m) { if (m.e === 'turn') { if (m.s.turn === api.seat && !m.s.darts.length) api.sfx('turn'); s = m.s; hold = fly = foe = null; info(); } if (m.e === 'hold') foe = { t: performance.now(), x: 0, y: 0 }; if (m.e === 'aim' && foe) { foe.x = m.x; foe.y = m.y; } if (m.e === 'dart') { fly = { d: m.dart, by: m.by, rem: m.rem, bust: m.bust, t0: m.t0 }; api.sfx('whoosh'); api.say(''); } }, end() {} };
}
