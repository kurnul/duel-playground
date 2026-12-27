import { boxLines } from '/shared/geometry.js';
import { C, disc } from '../stage.js';
import { drawCoin } from '../sol.js';
export function mount(st, api) {
  let s = null, L, hover = -1, drawn = {}, filled = {};
  function layout() { const g = Math.min(st.w - 60, st.h - 110, 600); L = { g, u: g / 5, x: (st.w - g) / 2, y: 58 + (st.h - 58 - g) / 2 - 10 }; } st.resized = layout; layout();
  const ends = (i) => { const { u, x, y } = L; if (i < 30) { const r = Math.floor(i / 5), c = i % 5; return [x + c * u, y + r * u, x + (c + 1) * u, y + r * u]; } const k = i - 30, r = Math.floor(k / 6), c = k % 6; return [x + c * u, y + r * u, x + c * u, y + (r + 1) * u]; };
  const pick = (p) => { let b = -1, d = L.u * 0.42; for (let i = 0; i < 60; i++) { if (s.lines[i] !== -1) continue; const [a, e, f, h] = ends(i), t = Math.max(0.12, Math.min(0.88, ((p.x - a) * (f - a) + (p.y - e) * (h - e)) / (L.u * L.u))), q = Math.hypot(p.x - a - (f - a) * t, p.y - e - (h - e) * t); if (q < d) { d = q; b = i; } } return b; };
  const mine = () => s && s.turn === api.seat;
  st.ptr = { down(p) { if (mine()) hover = pick(p); }, move(p) { if (mine()) hover = pick(p); }, hover(p) { hover = mine() ? pick(p) : -1; }, up(p) { if (!mine()) return; const i = pick(p); hover = -1; if (i >= 0) api.send('line', { i }); }, cancel() { hover = -1; } };
  st.draw = (c) => {
    if (!s) return; const now = performance.now(), { u, x, y } = L, me = api.seat, w = Math.max(6, u * 0.09);
    s.boxes.forEach((b, i) => { if (b < 0) return; const t = Math.min(1, (now - (filled[i] ?? 0)) / 180), z = u * t; c.fillStyle = b === me ? '#a9dbff' : '#ffc0db'; c.fillRect(x + (i % 5) * u + (u - z) / 2, y + Math.floor(i / 5) * u + (u - z) / 2, z, z); drawCoin(c, x + (i % 5 + 0.5) * u, y + (Math.floor(i / 5) + 0.5) * u + Math.sin(now / 420 + i) * 2, z * 0.27, { turn: Math.cos(now / 650 + i * 0.7) }); });
    c.lineCap = 'round'; for (let i = 0; i < 60; i++) { const o = s.lines[i], [a, b, e, f] = ends(i); if (o === -1) { if (i === hover) { c.strokeStyle = C.lime; c.globalAlpha = 0.5; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); c.globalAlpha = 1; } else { c.strokeStyle = C.slab2; c.lineWidth = 2; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); } continue; } const t = Math.min(1, (now - (drawn[i] ?? 0)) / 160); c.strokeStyle = i === s.last ? (o === me ? C.lime : C.violet) : C.chalk; c.lineWidth = i === s.last ? w * 1.25 : w; c.beginPath(); c.moveTo(a, b); c.lineTo(a + (e - a) * t, b + (f - b) * t); c.stroke(); }
    for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) disc(c, x + k * u, y + r * u, w * 0.95, C.chalk, C.road, 3);
  };
  function info() { api.turn(s.turn); api.score([0, 1].map((q) => s.boxes.filter((b) => b === q).length)); for (const q of [0, 1]) api.sub(q, 'boxes'); const me = mine(); api.say((s.note ? (me ? s.note : s.note.replace('Go again', 'They go again')) : '') || (me ? 'Draw a line' : 'Their line'), me); }
  return { sync(n) { s = n; info(); }, on(m) { if (m.e === 'turn') { const was = s?.turn; s = m.s; info(); if (mine() && was !== s.turn) api.sfx('turn'); } if (m.e === 'line') { s.lines[m.i] = m.by; s.last = m.i; drawn[m.i] = performance.now(); api.sfx('line'); m.got.forEach((b) => { s.boxes[b] = m.by; filled[b] = performance.now() + 120; }); if (m.got.length) { api.sfx(m.by === api.seat ? 'good' : 'blip'); info(); } } }, end() {} };
}
