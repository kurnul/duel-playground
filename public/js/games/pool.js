import { POOL, POCKETS, CUSHIONS } from '/shared/geometry.js';
import { C, text, disc, clamp, playSounds } from '../stage.js';
import { drawCoin } from '../sol.js';
const { W, H, R, HEAD, MAX } = POOL, COL = ['#f6f4ee', '#f2b705', '#2f6bff', '#e5383b', '#7a3cd6', '#f07b22', '#17a35b', '#8c2f39', '#101012'];
const color = (id) => COL[id > 8 ? id - 8 : id].match(/\w\w/g).map((h) => parseInt(h, 16));
export function mount(st, api) {
  let balls = {}, s = null, shot = null, aim = 0, foeAim = null, power = 0, pull = null, spin = { x: 0, y: 0 }, spinOpen = false, drag = null, L, lastAim = 0; const orient = {}, spr = {};
  for (let i = 0; i < 16; i++) { orient[i] = i ? turn([1, 0, 0, 0, 1, 0, 0, 0, 1], 0.3 * i, 0.5 * i % 1.2) : [1, 0, 0, 0, 1, 0, 0, 0, 1]; const c = document.createElement('canvas'); spr[i] = { c, x: c.getContext('2d'), dirty: true }; }
  function layout() {
    const side = 74, land = st.w > st.h * 1.25, a = 11; // a = rail thickness in table units
    const top = 48, w = st.w - side - 20, h = st.h - top - 10, tw = land ? W + a * 2 : H + a * 2, th = land ? H + a * 2 : W + a * 2, k = Math.min(w / tw, h / th);
    const x0 = (w + 10 - tw * k) / 2 + 5 + a * k, y0 = top + (h - th * k) / 2 + a * k;
    L = { k, land, x0, y0, px: x0 + (tw - a) * k + 38 + 4, p0: Math.max(top + 6, y0 - a * k + 8), p1: Math.min(st.h - 90, y0 + (th - a) * k - 74) };
    L.p1 = Math.max(L.p0 + 110, Math.min(L.p1, L.p0 + 460)); L.sp = { x: L.px, y: L.p1 + 48, r: 24 };
    L.out = land ? (x, y) => [x0 + x * k, y0 + y * k] : (x, y) => [x0 + y * k, y0 + (W - x) * k];
    L.in = land ? (x, y) => [(x - x0) / k, (y - y0) / k] : (x, y) => [W - (y - y0) / k, (x - x0) / k];
  }
  st.resized = layout; layout();
  const mine = () => s && s.turn === api.seat && !shot, cue = () => balls[0];
  function load(n) { s = n; balls = {}; for (const [id, x, y, on] of n.balls) balls[id] = { x, y, on }; pull = null; power = 0; foeAim = null; if (n.breaking && n.turn === api.seat) aim = 0; else if (n.turn === api.seat) aim = nearest(); info(); }
  function nearest() { let b, d = 1e9; for (let i = 1; i < 16; i++) { const q = balls[i]; if (!q?.on || !legal(i)) continue; const e = Math.hypot(q.x - cue().x, q.y - cue().y); if (e < d) { d = e; b = q; } } return b ? Math.atan2(b.y - cue().y, b.x - cue().x) : aim; }
  const kind = (id) => (id === 8 ? '8' : id < 8 ? 's' : 't'), left = (seat) => { const g = s.groups[seat]; return g ? Object.entries(balls).filter(([id, b]) => +id && b.on && kind(+id) === g).length : 7; };
  const legal = (id) => { const g = s.groups[s.turn]; return g ? kind(id) === (left(s.turn) ? g : '8') : id !== 8; };
  function info() {
    api.turn(s.turn); api.score([7 - left(0), 7 - left(1)]);
    for (const q of [0, 1]) { const g = s.groups[q]; api.sub(q, !g ? 'Table is open' : left(q) ? `${g === 's' ? 'Solids' : 'Stripes'}, ${left(q)} left` : 'On the 8'); }
    api.say((s.turn === api.seat ? (s.note && s.note !== 'You break' ? s.note + '. ' : '') + (s.breaking ? 'Your break' : s.hand ? 'Drag the cue ball anywhere' : 'Your shot') : s.breaking ? 'They break' : s.note === 'Go again' ? 'They go again' : s.note ? s.note + '. Their shot' : 'Their shot'), s.turn === api.seat);
  }
  st.ptr = {
    down(p) {
      if (!mine()) return;
      if (spinOpen) { const d = Math.hypot(p.x - st.w / 2, p.y - st.h / 2); if (d < 110) { drag = 'spin'; return st.ptr.move(p); } spinOpen = false; return; }
      if (Math.hypot(p.x - L.sp.x, p.y - L.sp.y) < 34) { spinOpen = true; api.sfx('tap'); return; }
      if (p.x > L.px - 36) { drag = 'power'; pull = p.y; return; }
      const [x, y] = L.in(p.x, p.y);
      if (s.hand && Math.hypot(x - cue().x, y - cue().y) < R * (p.touch ? 4 : 2.6)) { drag = 'place'; return; }
      drag = { p, a: aim, last: ang(p), moved: false };
    },
    move(p) {
      if (!drag || !mine()) return;
      if (drag === 'power') { power = clamp((p.y - pull) / (L.p1 - L.p0 - 30), 0, 1); relay(); }
      else if (drag === 'spin') { let x = (p.x - st.w / 2) / 90, y = (st.h / 2 - p.y) / 90; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } spin = { x, y }; }
      else if (drag === 'place') { const [x, y] = L.in(p.x, p.y), nx = clamp(x, R, s.breaking ? HEAD : W - R), ny = clamp(y, R, H - R); if (free(nx, ny)) { cue().x = nx; cue().y = ny; throttle(() => api.send('place', { x: nx, y: ny })); } }
      else { const a = ang(p); let d = a - drag.last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; drag.last = a; if (Math.hypot(p.x - drag.p.x, p.y - drag.p.y) > 5) drag.moved = true; if (drag.moved) { aim += d; relay(); } }
    },
    up(p) {
      if (!drag) return; const d = drag; drag = null; if (!mine()) return;
      if (d === 'power') { if (power > 0.04) { api.send('shoot', { a: aim, p: power, sx: spin.x, sy: spin.y }); shot = { wait: true, at: api.now() }; } power = 0; }
      else if (d === 'place') api.send('place', { x: cue().x, y: cue().y });
      else if (d.last !== undefined && !d.moved) { aim = ang(p); relay(); }
    },
    cancel() { drag = null; power = 0; },
  };
  const keys = (e) => { if (!mine()) return; const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { aim += k * (e.shiftKey ? 0.03 : 0.0035); relay(); e.preventDefault(); } }; addEventListener('keydown', keys);
  const ang = (p) => { const [x, y] = L.in(p.x, p.y); return Math.atan2(y - cue().y, x - cue().x); };
  const free = (x, y) => Object.entries(balls).every(([id, b]) => id === '0' || !b.on || Math.hypot(b.x - x, b.y - y) > 2 * R + 0.1);
  function throttle(f) { const n = performance.now(); if (n - lastAim > 70) { lastAim = n; f(); } }
  const relay = () => throttle(() => api.send('aim', { a: aim, p: power }));

  function rayHit(x, y, a) { // first ball or rail along the aim line
    const dx = Math.cos(a), dy = Math.sin(a); let t = 1e9, hit = null;
    for (let i = 1; i < 16; i++) { const b = balls[i]; if (!b?.on) continue; const ex = b.x - x, ey = b.y - y, p = ex * dx + ey * dy; if (p <= 0) continue; const q = ex * ex + ey * ey - p * p; if (q >= 4 * R * R) continue; const u = p - Math.sqrt(4 * R * R - q); if (u < t) { t = u; hit = i; } }
    for (const [v, d, lim] of [[x, dx, W], [y, dy, H]]) { if (d > 0) { const u = (lim - R - v) / d; if (u < t) { t = u; hit = null; } } else if (d < 0) { const u = (R - v) / d; if (u < t) { t = u; hit = null; } } }
    return { t: Math.max(0, t), hit };
  }
  const P = (c, pts) => { c.beginPath(); pts.forEach((p, i) => { const q = L.out(...p); i ? c.lineTo(...q) : c.moveTo(...q); }); };
  function drawAim(c, a, pw, col) {
    const b = cue(); if (!b?.on) return; const { t, hit } = rayHit(b.x, b.y, a), gx = b.x + Math.cos(a) * t, gy = b.y + Math.sin(a) * t;
    c.strokeStyle = col; c.lineWidth = 2; P(c, [[b.x + Math.cos(a) * R, b.y + Math.sin(a) * R], [gx, gy]]); c.stroke();
    const g = L.out(gx, gy), bad = hit && !legal(hit); disc(c, ...g, R * L.k, null, bad ? '#ff6b57' : col, 2);
    if (bad) { c.beginPath(); c.moveTo(g[0] - 5, g[1] - 5); c.lineTo(g[0] + 5, g[1] + 5); c.moveTo(g[0] + 5, g[1] - 5); c.lineTo(g[0] - 5, g[1] + 5); c.stroke(); }
    else if (hit) { const o = balls[hit], n = Math.atan2(o.y - gy, o.x - gx), cut = Math.cos(n - a); P(c, [[o.x, o.y], [o.x + Math.cos(n) * (10 + 26 * cut), o.y + Math.sin(n) * (10 + 26 * cut)]]); c.stroke(); const side = Math.sin(a - n) > 0 ? 1 : -1, sl = Math.abs(Math.sin(a - n)); if (sl > 0.05) { c.globalAlpha = 0.6; P(c, [[gx, gy], [gx + Math.cos(n + side * Math.PI / 2) * 20 * sl, gy + Math.sin(n + side * Math.PI / 2) * 20 * sl]]); c.stroke(); c.globalAlpha = 1; } }
    const back = R + 2 + pw * 24, len = 105, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux; // the cue stick
    c.fillStyle = '#dd9c58'; const q = (d, w) => L.out(b.x - ux * d + px * w, b.y - uy * d + py * w); c.beginPath(); c.moveTo(...q(back, 0.7)); c.lineTo(...q(back + len, 1.7)); c.lineTo(...q(back + len, -1.7)); c.lineTo(...q(back, -0.7)); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(...q(back, 0.8)); c.lineTo(...q(back + 3, 0.85)); c.lineTo(...q(back + 3, -0.85)); c.lineTo(...q(back, -0.8)); c.fill();
  }
  function sprite(id) { // a lit, rolling ball
    const o = spr[id], r = Math.max(4, Math.round(R * L.k * st.d)), n = r * 2 + 2; if (o.c.width !== n) { o.c.width = o.c.height = n; o.dirty = true; } if (!o.dirty) return o.c; o.dirty = false;
    const im = o.x.createImageData(n, n), d = im.data, m = orient[id], base = color(id), stripe = id > 8;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i - r - 0.5) / r, y = (j - r - 0.5) / r, q = x * x + y * y; if (q > 1.08) continue; const z = Math.sqrt(Math.max(0, 1 - q)), k = (j * n + i) * 4;
      const by = m[1] * x + m[4] * y + m[7] * z, bz = m[2] * x + m[5] * y + m[8] * z; let col = base;
      if (id === 0) col = Math.abs(bz) > 0.975 ? [229, 56, 59] : base; else if (Math.abs(bz) > 0.9) col = [246, 244, 238]; else if (stripe && Math.abs(by) > 0.56) col = [246, 244, 238];
      const li = 0.62 + 0.42 * Math.max(0, -0.4 * x - 0.55 * y + 0.73 * z), sp = Math.max(0, -0.42 * x - 0.55 * y + 0.72 * z) ** 40 * 170;
      for (let e = 0; e < 3; e++) d[k + e] = Math.min(255, col[e] * li + sp); d[k + 3] = 255 * clamp((1.04 - Math.sqrt(q)) * r, 0, 1);
    }
    o.x.putImageData(im, 0, 0);
    if (id) for (const f of [1, -1]) { const x = m[2] * f, y = m[5] * f, z = m[8] * f; if (z > 0.45) { o.x.save(); o.x.translate(r + 1 + x * r, r + 1 + y * r); o.x.rotate(Math.atan2(y, x)); o.x.scale(z, 1); o.x.rotate(-Math.atan2(y, x)); text(o.x, id, 0, r * 0.04, r * 0.52, '#111'); o.x.restore(); } }
    return o.c;
  }
  st.draw = (c) => {
    if (!s) return; const now = api.now(), k = L.k;
    if (shot && !shot.wait) { const f = Math.max(0, (now - shot.t0) * 0.06); playSounds(shot, now);
      for (const [id, p] of Object.entries(shot.paths)) { const n = p.p.length / 2, i = clamp(f - p.s, 0, n - 1), a = Math.floor(i), b = Math.min(n - 1, a + 1), u = i - a, x = (p.p[a * 2] * (1 - u) + p.p[b * 2] * u) / 20, y = (p.p[a * 2 + 1] * (1 - u) + p.p[b * 2 + 1] * u) / 20, q = balls[id], dx = x - q.x, dy = y - q.y; if (dx || dy) { const [ox, oy] = L.land ? [dx, dy] : [dy, -dx]; orient[id] = turn(orient[id], oy / R, -ox / R); spr[id].dirty = true; } q.x = x; q.y = y; if (shot.potted.includes(+id) && i >= n - 1.01) q.on = 0; }
    } else if (shot && now - shot.at > 1500) shot = null;
    // table
    const r = (a, b, e, f) => { const p = L.out(a, b), q = L.out(e, f); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])]; };
    c.fillStyle = 'rgb(34 48 92 / .12)'; const rr = r(-11, -11, W + 11, H + 11); c.beginPath(); c.roundRect(rr[0], rr[1] + 7, rr[2], rr[3], 20); c.fill(); c.fillStyle = '#ffb3d6'; c.beginPath(); c.roundRect(...rr, 20); c.fill(); c.fillStyle = '#dcf0ff'; c.fillRect(...r(-5, -5, W + 5, H + 5)); { const m = L.out(W / 2, H / 2); drawCoin(c, ...m, 17 * k, { alpha: 0.3, rot: Math.sin(now / 1400) * 0.16 }); }
    c.fillStyle = '#9fd2fb'; for (const q of CUSHIONS) { P(c, q); c.closePath(); c.fill(); }
    c.strokeStyle = '#fff'; c.lineWidth = 2; P(c, [[HEAD, 0], [HEAD, H]]); c.stroke(); disc(c, ...L.out(POOL.FOOT, H / 2), 2.5, '#8cc6f5');
    for (const h of POCKETS) disc(c, ...L.out(h.x, h.y), h.r * k, C.ink);
    for (let i = 1; i < 8; i++) if (i !== 4) for (const y of [-8, H + 8]) disc(c, ...L.out(i * W / 8, y), 2.5, '#fff'); for (let i = 1; i < 4; i++) for (const x of [-8, W + 8]) disc(c, ...L.out(x, i * H / 4), 2.5, '#fff');
    for (const b of Object.values(balls)) if (b.on) disc(c, ...L.out(b.x, b.y).map((v, i) => v + R * k * (i ? 0.3 : 0.12)), R * k, 'rgb(34 48 92 / .22)');
    for (const [id, b] of Object.entries(balls)) if (b.on) { const [x, y] = L.out(b.x, b.y), im = sprite(+id), z = R * k * 1.04; c.drawImage(im, x - z, y - z, z * 2, z * 2); }
    if (mine()) { if (s.hand && drag !== 'place') disc(c, ...L.out(cue().x, cue().y), R * k * (1.7 + 0.15 * Math.sin(now / 160)), null, C.lime, 2); if (drag !== 'place') drawAim(c, aim, power, C.lime); }
    else if (foeAim && !shot) drawAim(c, foeAim.a, foeAim.p, C.violet);
    // power strip and spin
    c.globalAlpha = mine() ? 1 : 0.35; const y0 = L.p0, y1 = L.p1; c.fillStyle = '#ffe3ef'; c.beginPath(); c.roundRect(L.px - 22, y0, 44, y1 - y0, 14); c.fill(); c.save(); c.clip(); c.fillStyle = C.me; c.fillRect(L.px - 22, y0, 44, (y1 - y0) * power); c.restore(); const cy = y0 + power * (y1 - y0 - 30);
    c.save(); c.beginPath(); c.rect(L.px - 22, y0, 44, y1 - y0); c.clip(); c.fillStyle = '#dd9c58'; c.beginPath(); c.moveTo(L.px - 4, cy + 12); c.lineTo(L.px + 4, cy + 12); c.lineTo(L.px + 9, cy + y1 - y0 + 40); c.lineTo(L.px - 9, cy + y1 - y0 + 40); c.fill(); c.fillStyle = C.ink; c.fillRect(L.px - 4.500, cy + 6, 9, 9); c.restore();
    if (power > 0) text(c, Math.round(power * 100), L.px, y0 - 14, 16); ballSpin(c, L.sp.x, L.sp.y, L.sp.r); c.globalAlpha = 1;
    if (spinOpen) { c.fillStyle = 'rgb(255 255 255 / .9)'; c.fillRect(0, 0, st.w, st.h); ballSpin(c, st.w / 2, st.h / 2, 104, 0.865); text(c, 'Where to strike the cue ball', st.w / 2, st.h / 2 - 134, 18); text(c, 'Top rolls on, bottom pulls back, sides bend off the rail', st.w / 2, st.h / 2 + 132, 14, C.dim, { font: '"DM Sans"', weight: 500 }); }
  };
  function ballSpin(c, x, y, r, k = 0.7) { disc(c, x, y, r, '#fff', C.edge, 3); c.strokeStyle = 'rgb(34 48 92 / .18)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke(); disc(c, x + spin.x * r * k, y - spin.y * r * k, Math.max(5, r * 0.13), C.violet); }
  return {
    sync(n) { shot = null; load(n); },
    on(m) {
      if (m.e === 'turn') { const was = s?.turn; shot = null; spin = { x: 0, y: 0 }; load(m.s); if (m.s.turn === api.seat) api.sfx('turn'); if (/Scratch|Missed|wrong|8 first|time/.test(m.s.note)) { api.shout(m.s.note.startsWith('Scratch') ? 'Scratch' : 'Foul', was); if (was === api.seat) api.sfx('bad'); } }
      if (m.e === 'aim') foeAim = m; if (m.e === 'cue' && drag !== 'place' && balls[0]) { balls[0].on = 1; balls[0].x = m.x; balls[0].y = m.y; }
      if (m.e === 'shot') { shot = { ...m, si: 0 }; foeAim = null; spinOpen = false; aim = m.a; api.turn(null); api.say(''); api.sfx('cue', m.p); }
    },
    end() { removeEventListener('keydown', keys); },
  };
}
function turn(m, ax, ay) { const t = Math.hypot(ax, ay); if (!t) return m; const x = ax / t, y = ay / t, s = Math.sin(t), c = Math.cos(t), u = 1 - c; const r = [c + x * x * u, x * y * u, y * s, x * y * u, c + y * y * u, -x * s, -y * s, x * s, c], o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(r[i * 3] * m[j] + r[i * 3 + 1] * m[3 + j] + r[i * 3 + 2] * m[6 + j]); return o; }
