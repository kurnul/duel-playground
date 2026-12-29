// The site answers every touch: paw prints behind the mouse, a pop and a rising note on every click, pets that watch you and squeak.
import { drawCoin } from './sol.js'; import { sfx } from './sfx.js';
const COL = ['#ffe14d', '#ff9fd0', '#7fdcff', '#8ff5c6', '#fff'], body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)'), quiet = () => body.classList.contains('still') || calm.matches, fighting = () => !document.querySelector('#match').hidden;
const cv = document.createElement('canvas'); cv.id = 'feel'; cv.setAttribute('aria-hidden', 'true'); body.append(cv); const c = cv.getContext('2d'); let w = 0, h = 0, raf = 0, last = 0, far = 0, side = 1, px = -1, py = -1, n = 0, run = 0, runAt = 0, hop = 0, hopAt = 0; const L = [];
const fit = () => { const d = Math.min(2, devicePixelRatio || 1); w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); }; addEventListener('resize', fit); fit();
// an open dialog covers everything else, so the canvas moves inside it
const add = (o) => { const at = document.querySelector('dialog[open]') ?? body; if (cv.parentNode !== at) at.append(cv); if (L.length > 130) L.shift(); L.push({ t: 0, vx: 0, vy: 0, g: 0, rot: 0, spin: 0, ...o }); if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); } };
function paw(z) { c.beginPath(); c.ellipse(0, z * 0.28, z * 0.5, z * 0.4, 0, 0, 7); for (const [x, y] of [[-0.55, -0.22], [-0.2, -0.55], [0.2, -0.55], [0.55, -0.22]]) { c.moveTo(x * z + z * 0.18, y * z); c.ellipse(x * z, y * z, z * 0.18, z * 0.23, 0, 0, 7); } c.fill(); }
function star(z) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? z * 0.48 : z; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); }
function heart(z) { c.beginPath(); c.moveTo(0, z * 0.9); c.bezierCurveTo(-z * 1.6, -z * 0.2, -z * 0.8, -z * 1.3, 0, -z * 0.5); c.bezierCurveTo(z * 0.8, -z * 1.3, z * 1.6, -z * 0.2, 0, z * 0.9); c.fill(); }
function draw(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; c.clearRect(0, 0, w, h);
  for (let i = L.length; i--;) { const p = L[i]; p.t += dt; const k = p.t / p.l; if (k >= 1) { L.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt; c.save(); c.translate(p.x, p.y); c.globalAlpha = (p.a ?? 1) * (k > 0.45 ? (1 - k) / 0.55 : 1); if (p.k === 'ring') { c.strokeStyle = p.c; c.lineWidth = 7 * (1 - k); c.beginPath(); c.arc(0, 0, p.z * (1 - (1 - k) ** 3), 0, 7); c.stroke(); } else if (p.k === 'coin') drawCoin(c, 0, 0, p.z, { turn: Math.cos(p.t * 12) }); else { c.rotate(p.rot); c.fillStyle = p.c; const z = p.z * Math.min(1, 0.4 + p.t * 9); p.k === 'paw' ? paw(z) : p.k === 'heart' ? heart(z) : star(z); } c.restore(); }
  raf = L.length ? requestAnimationFrame(draw) : 0; if (!raf) c.clearRect(0, 0, w, h);
}
export function spray(x, y, kinds, count, power = 1) { if (quiet()) return; for (let i = 0; i < count; i++) { const a = (i / count) * 6.28 + Math.random() * 0.5, v = (130 + Math.random() * 190) * power; add({ k: kinds[i % kinds.length], x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 620, z: 7 + Math.random() * 6, c: COL[(n + i) % 5], l: 0.55 + Math.random() * 0.3, rot: a, spin: 5 }); } }

// ---- the mouse ----
let eyes = [], eyesAt = 0, seats = [], pend = 0;
function look() { // pets near the top of the screen follow the pointer with their eyes, and the crowd hops as you pass
  pend = 0; if (quiet() || fighting()) return; const now = performance.now(); if (now - eyesAt > 700) { eyesAt = now; eyes = [...document.querySelectorAll('.pet .eye')].map((e) => [e, e.closest('svg').getBoundingClientRect()]).filter(([, r]) => r.width > 60 && r.bottom > 0 && r.top < h).slice(0, 14); seats = [...document.querySelectorAll('.yard img')].map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.bottom > 0); }
  for (const [e, r] of eyes) { const dx = px - r.left - r.width / 2, dy = py - r.top - r.height * 0.55, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * 7; e.style.translate = `${(dx / d * k).toFixed(1)}px ${(dy / d * k).toFixed(1)}px`; }
  for (const [e, r] of seats) if (Math.hypot(px - r.left - r.width / 2, py - r.top - r.height / 2) < r.width * 0.8 && !e.classList.contains('hop')) { e.classList.add('hop'); setTimeout(() => e.classList.remove('hop'), 480); }
}
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return; const dx = e.clientX - px, dy = e.clientY - py, d = Math.hypot(dx, dy); if (px < 0) { px = e.clientX; py = e.clientY; return; } px = e.clientX; py = e.clientY; if (!pend) pend = requestAnimationFrame(look); if (quiet() || fighting()) return;
  far += d; if (far > 44) { far = 0; side = -side; const a = Math.atan2(dy, dx); add({ k: 'paw', x: px - Math.cos(a) * 14 - Math.sin(a) * 8 * side, y: py - Math.sin(a) * 14 + Math.cos(a) * 8 * side, rot: a + Math.PI / 2, z: 11, c: COL[n++ % 5], l: 0.75, a: 0.85 }); if (d > 60) add({ k: 'star', x: px, y: py, vx: -dx * 1.5, vy: -dy * 1.5, z: 5, c: COL[n % 5], l: 0.4, spin: 6 }); }
}, { passive: true });

// ---- clicks and hovers: each one in a row plays the next note up ----
let over = null; addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse' || fighting()) return; const b = e.target.closest?.('button,a,summary,.stadium'); if (b === over) return; over = b; if (!b || b.disabled || b.className === 'stadium') return; const now = performance.now(); hop = now - hopAt < 900 ? hop + 1 : 0; hopAt = now; sfx.play('hover', hop); });
addEventListener('pointerdown', (e) => {
  if (e.button || fighting()) return; const now = performance.now(), x = e.clientX, y = e.clientY, b = e.target.closest?.('button,a'); run = now - runAt < 650 ? run + 1 : 0; runAt = now; if (!quiet()) add({ k: 'ring', x, y, z: 34 + Math.min(run, 10) * 5, c: COL[run % 5], l: 0.38 });
  const p = !b && e.target.closest?.('.pet, .rider'); if (p) { poke(p.closest('.rider')?.querySelector('.bod') ?? p, x, y); return; } spray(x, y, b ? ['coin', 'star'] : ['star'], b ? 9 : 4 + Math.min(run, 8), b ? 1 : 0.75); sfx.play('note', run);
}, { passive: true });
function poke(el, x, y) { el.classList.remove('poke'); void el.offsetWidth; el.classList.add('poke'); setTimeout(() => el.classList.remove('poke'), 520); spray(x, y, ['heart', 'star'], 9); sfx.play('squeak', run); }
addEventListener('input', (e) => { if (e.target.matches?.('input')) sfx.play('note', Math.floor(Math.random() * 7)); });

// ---- each section grows its ears as it arrives ----
const seen = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('perk'); seen.unobserve(x.target); if (scrollY > 40) sfx.play('drop'); } }), { threshold: 0.12 });
const page = document.querySelector('#page'), watch = () => { eyesAt = 0; for (const s of page.children) if (s.matches('section') && !s.classList.contains('ears')) { s.classList.add('ears'); seen.observe(s); } }; new MutationObserver(watch).observe(page, { childList: true }); watch();
