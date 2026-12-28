// Pet battle: a ring, two pets, four big buttons.
import { MOVES, STARS } from '/shared/pets.js';
import { petImg } from '../pets.js'; import { drawCoin } from '../sol.js'; import { disc, text, clamp, BLACK } from '../stage.js';
const ICONS = {
  pounce: '<path d="M10 30c-3-9 1-16 6-16 3 0 4 3 5 6 0-6 1-13 6-13s5 6 5 12c1-5 3-9 7-8s4 7 3 13c-2 11-8 16-16 16S13 38 10 30z"/>', guard: '<path d="M25 6l16 6v11c0 11-7 17-16 21C16 40 9 34 9 23V12z"/>',
  treat: '<path d="M14 15a7 7 0 1 0-4 11 7 7 0 1 0 6 9l19-16a7 7 0 1 0 5-11 7 7 0 1 0-9-5z" transform="translate(0 2)"/>', mega: '<path d="M29 4 9 28h13l-3 18 22-26H27z"/>',
};
const LINE = ['#ff5f9e', '#ffe14d', '#5ff0b0', '#5fd0ff', '#ff9b54', '#fff'];
export function mount(st, api) {
  const me = api.seat, seats = [me, 1 - me], bits = [], pops = [], still = document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s = null, hit = null, shake = 0, shown = [null, null], last = performance.now();
  const crowd = Array.from({ length: 44 }, (_, i) => ({ id: ['bolt', 'cat', 'eight', 'cup', 'stick', 'flame', 'planet', 'eye', 'robot', 'rocket', 'shark', 'gem', 'crown', 'pup'][(i * 5) % 14], tint: i % 8, row: i % 3, k: i }));
  const box = document.createElement('div'); box.className = 'moves'; st.host.append(box);
  function buttons() {
    const can = s?.open && !s.mine; box.innerHTML = Object.entries(MOVES).map(([k, m]) => { const no = !can || (k === 'mega' && s.stars[me] < STARS); return `<button class="mv-${k} ${s?.mine === k ? 'on' : ''} ${k === 'mega' && s?.stars[me] >= STARS ? 'hot' : ''}" data-m="${k}" ${no ? 'disabled' : ''}><svg viewBox="0 0 50 50" aria-hidden="true">${ICONS[k]}</svg><b>${m.name}</b><small>${m.tip}</small></button>`; }).join('');
  }
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b || b.disabled || !s?.open || s.mine) return; s.mine = b.dataset.m; api.send('move', { m: s.mine }); api.sfx('press'); buttons(); say(); });
  const keys = (e) => { const b = box.children[Number(e.key) - 1]; if (b && !e.target.closest?.('input')) b.click(); }; addEventListener('keydown', keys);
  function say() { if (!s) return; if (!s.open) return api.say(''); api.say(s.mine ? (s.locked[1 - me] ? '' : 'Waiting for them') : s.locked[1 - me] ? 'They picked. Your move!' : 'Pick a move', !s.mine); }
  const X = (seat) => (seat === me ? 0.27 : 0.73), size = () => Math.min(st.w * 0.36, (st.h - 170) * 0.5, 330), floor = () => st.h - box.offsetHeight - Math.max(34, st.h * 0.06);
  const ease = (k) => 1 - (1 - k) ** 3, burst = (x, y, n, big = 1) => { if (still) n = Math.min(n, 5); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (90 + Math.random() * 380) * big; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, r: 5 + Math.random() * 11, c: LINE[i % 6], t: 0, l: 0.6 + Math.random() * 0.6, star: i % 3 === 0 }); } }, pop = (x, y, t, c, z) => pops.push({ x, y, t: String(t), c, z, at: performance.now() });
  function status(a) { api.score(a.hp); for (const i of [0, 1]) api.sub(i, `Strength ${s.power[i]}`); }
  st.draw = (c, w, h) => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), T = still ? 0 : now / 1000, S = size(), F = floor(); last = now; if (!s) return;
    shake = Math.max(0, shake - dt * 34); c.save(); if (!still) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a16b8'); g.addColorStop(0.5, '#8a45ff'); g.addColorStop(1, '#6a2be0'); c.fillStyle = g; c.fillRect(-30, -30, w + 60, h + 60);
    c.save(); c.translate(w / 2, F * 0.5); c.globalAlpha = 0.09; c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); const a = T * 0.12; c.lineTo(Math.cos(a) * w * 1.3, Math.sin(a) * w * 1.3); c.lineTo(Math.cos(a + 0.2) * w * 1.3, Math.sin(a + 0.2) * w * 1.3); c.fill(); } c.restore();
    const cs = clamp(w / 13, 56, 92), end = F - S * 0.98, rows = clamp(Math.ceil((end - 50) / (cs * 0.62)), 2, 9), top = end - rows * cs * 0.62 - cs * 0.1, cheer = hit ? 1.9 : 1; // the stands fill whatever room there is
    for (let r = 0; r < rows; r++) { const y = top + r * cs * 0.62, n = Math.ceil(w / (cs * 0.86)) + 1; c.fillStyle = ['#3b1096', '#4917b0', '#571fca'][r % 3]; c.fillRect(-30, y + cs * 0.52, w + 60, cs * 0.7); for (let i = 0; i < n; i++) { const q = crowd[(i * 3 + r * 11) % crowd.length], im = petImg(q.id, { tint: q.tint, mood: hit && (i + r) % 2 ? 'happy' : '' }); if (im.complete && im.width) c.drawImage(im, (i - (r % 2) * 0.5) * cs * 0.86 - cs * 0.1, y - Math.abs(Math.sin(T * 3.4 * cheer + i * 1.7 + r)) * cs * 0.17 * cheer, cs, cs * 0.98); } }
    c.fillStyle = 'rgb(60 14 150 / .3)'; c.fillRect(-30, top - 20, w + 60, end - top + cs * 0.75);
    c.fillStyle = '#38108c'; c.beginPath(); c.ellipse(w / 2, F + S * 0.13, w * 0.52, S * 0.3, 0, 0, 7); c.fill(); c.fillStyle = '#ffe14d'; c.beginPath(); c.ellipse(w / 2, F + S * 0.05, w * 0.51, S * 0.28, 0, 0, 7); c.fill(); c.fillStyle = '#ff9fd0'; c.beginPath(); c.ellipse(w / 2, F + S * 0.035, w * 0.48, S * 0.25, 0, 0, 7); c.fill(); c.fillStyle = '#ffc4e3'; c.beginPath(); c.ellipse(w / 2, F + S * 0.03, w * 0.25, S * 0.13, 0, 0, 7); c.fill();
    if (api.pot) { const cr = clamp(S * 0.085, 13, 24), n = 5; for (let i = 0; i < n; i++) drawCoin(c, w / 2 + (i - 2) * cr * 1.25, F + S * 0.05 - (2 - Math.abs(i - 2)) * cr * 0.6, cr, { turn: Math.cos(T * 2 + i) }); }
    const t = hit ? (now - hit.at) / 1000 : 9; if (hit && !hit.done && t > 0.42) land();
    for (const i of [1 - me, me]) {
      const dir = i === me ? 1 : -1, x0 = w * X(i), big = 0.92 + s.power[i] * 0.022, Z = S * big; let x = x0, y = F, sx = 1, sy = 1, rot = 0, mood = 'mad'; const idle = Math.sin(T * 5 + i * 2); sy += idle * 0.025; sx -= idle * 0.02;
      if (hit && t < 1.9) { const m = hit.moves[i], o = hit.moves[1 - i], hurt = hit.dmg[i] > 0 && t > 0.42;
        if (m === 'pounce' || m === 'mega') { const k = t < 0.18 ? -0.12 * ease(t / 0.18) : t < 0.42 ? -0.12 + 1.12 * ease((t - 0.18) / 0.24) : t < 0.85 ? 1 - ease((t - 0.42) / 0.43) : 0, reach = w * (o === 'pounce' || o === 'mega' ? 0.13 : 0.3); x += dir * k * reach; y -= Math.max(0, Math.sin(clamp((t - 0.18) / 0.67, 0, 1) * Math.PI)) * S * (m === 'mega' ? 0.5 : 0.2); rot = dir * k * 0.3; if (m === 'mega') { sx *= 1 + 0.25 * Math.max(0, k); sy *= 1 + 0.25 * Math.max(0, k); } }
        if (m === 'guard') { sx *= 1.05; sy *= 0.93; mood = ''; } if (m === 'treat') { mood = 'happy'; y -= Math.abs(Math.sin(t * 9)) * S * 0.09 * (t < 1.1 ? 1 : 0); }
        if (hurt) { mood = 'hurt'; const k = Math.max(0, 1 - (t - 0.42) / 0.55); x -= dir * k * S * 0.22; rot -= dir * k * 0.35; if (Math.floor(t * 16) % 2 && k > 0) c.globalAlpha = 0.55; } }
      if (hit?.end && t > 0.42 && hit.hp[i] <= 0) { mood = 'ko'; const k = ease(clamp((t - 0.5) / 0.6, 0, 1)); rot = -dir * 1.45 * k; y += S * 0.02 * k; } else if (hit?.end && t > 1.1) { mood = 'happy'; y -= Math.abs(Math.sin(T * 7)) * S * 0.16; }
      c.save(); c.globalAlpha *= 0.28; c.fillStyle = '#2a1259'; c.beginPath(); c.ellipse(x, F + S * 0.01, Z * 0.32, Z * 0.07, 0, 0, 7); c.fill(); c.restore();
      if (s.power[i] >= 5) { c.save(); c.globalAlpha = 0.24 + 0.12 * Math.sin(T * 6); disc(c, x, y - Z * 0.44, Z * 0.58, s.power[i] >= 8 ? '#ffe14d' : '#7fdcff'); c.restore(); }
      const im = petImg(api.pet(i), { gloves: true, mood }); c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx * (i === me ? 1 : -1), sy); if (im.complete && im.width) c.drawImage(im, -Z * 0.56, -Z * 1.06, Z * 1.12, Z * 1.1); c.restore(); c.globalAlpha = 1;
      if (hit && t < 1.3 && hit.moves[i] === 'guard') { c.save(); c.globalAlpha = 0.45 * Math.min(1, (1.3 - t) * 3); disc(c, x + dir * S * 0.08, y - Z * 0.44, Z * 0.62, '#7fdcff', '#fff', 7); c.restore(); }
      // health and stars, over the pet
      const bw = clamp(w * 0.34, 118, 300), bx = w * X(i) - bw / 2, by = Math.max(46, F - S * 1.3), a = shown[i] ??= s.hp[i]; shown[i] += (s.hp[i] - a) * Math.min(1, dt * 7); const pill = (px, ww, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(px, by, Math.max(0, ww), 24, 12); c.fill(); };
      c.fillStyle = '#2a1259'; c.beginPath(); c.roundRect(bx - 5, by - 5, bw + 10, 34, 17); c.fill(); pill(bx, bw, '#5a3a9c'); const part = clamp(shown[i] / s.max[i], 0, 1); if (part > 0.01) pill(bx, Math.max(22, bw * part), part > 0.5 ? '#4fe89f' : part > 0.25 ? '#ffd23d' : '#ff5f7a'); c.save(); c.globalAlpha = 0.4; if (part > 0.12) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(bx + 8, by + 4, bw * part - 16, 5, 3); c.fill(); } c.restore();
      text(c, `${Math.max(0, Math.round(shown[i]))}`, bx + bw / 2, by + 13, 15, '#2a1259'); for (let k = 0; k < STARS; k++) star(c, bx + bw / 2 + (k - 1) * 30, by + 46, 12, k < s.stars[i] ? '#ffe14d' : '#4a23a0', k < s.stars[i] && s.stars[i] === STARS ? 1 + 0.18 * Math.sin(T * 9 + k) : 1);
      if (s.open && s.locked[i]) { c.save(); c.translate(x + dir * S * 0.05, y - Z * 1.0); disc(c, 0, 0, 21, '#fff', '#2a1259', 4); text(c, i === me ? '✓' : '?', 0, 1, 22, '#2a1259'); c.restore(); }
    }
    if (hit && t < 1.7) for (const i of [0, 1]) { const x = w * X(i), y = F - S * 1.3 + 86, k = Math.min(1, t / 0.14); c.save(); c.translate(x, y); c.scale(k, k); c.font = `17px ${BLACK}`; const n = MOVES[hit.moves[i]].name, tw = c.measureText(n).width + 30; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-tw / 2, -17, tw, 34, 17); c.fill(); text(c, n, 0, 1, 17, '#2a1259'); c.restore(); }
    for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t > b.l) { bits.splice(i, 1); continue; } b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = 1 - (b.t / b.l) ** 2; b.star ? star(c, b.x, b.y, b.r, b.c, 1, b.t * 8) : disc(c, b.x, b.y, b.r * 0.7, b.c); } c.globalAlpha = 1;
    for (let i = pops.length; i--;) { const p = pops[i], k = (now - p.at) / 1200; if (k > 1) { pops.splice(i, 1); continue; } const z = p.z * (k < 0.12 ? 0.5 + k * 6 : 1.22 - Math.min(0.22, (k - 0.12) * 2)); c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; c.font = `${z}px ${BLACK}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = z * 0.24; c.strokeStyle = '#2a1259'; c.strokeText(p.t, p.x, p.y - k * 60); c.fillStyle = p.c; c.fillText(p.t, p.x, p.y - k * 60); } c.globalAlpha = 1; c.restore();
  };
  function star(c, x, y, r, f, k = 1, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = f; c.lineJoin = 'round'; c.lineWidth = r * 0.45; c.strokeStyle = '#2a1259'; c.stroke(); c.fill(); c.restore(); }
  function land() { // the moment both moves connect
    hit.done = true; const S = size(), F = floor(), mega = hit.moves.includes('mega'), pain = hit.dmg[0] + hit.dmg[1]; s = { ...s, hp: hit.hp, stars: hit.stars }; status(hit); shake = pain ? (mega ? 40 : 18) : 0;
    for (const i of seats) { const x = st.w * X(i), y = F - S * 0.5; if (hit.dmg[i]) { burst(x, y, mega ? 46 : 22, mega ? 1.5 : 1); pop(x, y + S * 0.1, `-${hit.dmg[i]}`, hit.dmg[i] > 24 ? '#ffe14d' : '#ff7fa8', clamp(S * 0.3, 40, 90)); } if (hit.heal[i]) pop(x + S * 0.3, y - S * 0.12, `+${hit.heal[i]}`, '#5ff0b0', clamp(S * 0.17, 26, 50)); if (hit.tag[i]) pop(x, Math.max(46, F - S * 1.3) - 26, hit.tag[i], '#fff', clamp(S * 0.16, 22, 46)); }
    api.sfx(mega ? 'boom' : pain ? 'thunk' : 'good'); if (hit.tag.includes('Blocked!')) api.sfx('k', 1); if (hit.end && hit.hp.some((h) => h <= 0)) { api.shout('KO!', hit.hp[me] > 0 ? me : 1 - me); api.sfx('slam'); } if (navigator.vibrate && hit.dmg[me]) navigator.vibrate(mega ? 120 : 45);
  }
  return {
    sync(x) { s = x; hit = null; shown = [...x.hp]; status(x); buttons(); say(); },
    on(m) {
      if (m.e === 'round') { s = m.s; hit = null; status(s); if (s.round === 1) { api.shout('FIGHT!'); api.sfx('go'); } else api.sfx('turn'); buttons(); say(); }
      if (m.e === 'locked') { if (s) { s.locked = s.locked.map((v, i) => v || i === m.by); if (m.by !== me) api.sfx('blip'); say(); } }
      if (m.e === 'clash') { if (!s) return; s = { ...s, open: false, mine: m.moves[me] }; hit = { ...m, at: performance.now() }; api.sfx('whoosh', 1); buttons(); say(); }
    },
    end() { box.remove(); removeEventListener('keydown', keys); },
  };
}
