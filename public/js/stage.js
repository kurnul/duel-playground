// Canvas host shared by the eight games: sizing, one draw loop, pointer input, replay helpers.
import { sfx } from './sfx.js';
export const C = { road: '#ffffff', slab: '#e8f1fd', slab2: '#c9d9f0', chalk: '#2a1259', white: '#ffffff', dim: '#5c6a91', lime: '#1f8be6', me: '#7cc6ff', vio: '#ff9ccb', violet: '#e8488f', ink: '#2a1259', sun: '#ffd93b', edge: '#8cc6f5' };
export const BLACK = '"Archivo Black","Arial Black",sans-serif', TEXT = '"DM Sans",system-ui,sans-serif';
export class Stage {
  constructor(host) {
    this.host = host; this.cv = document.createElement('canvas'); host.append(this.cv); this.c = this.cv.getContext('2d'); this.w = this.h = 1;
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host); this.fit();
    const at = (e) => { const r = this.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, touch: e.pointerType !== 'mouse', t: performance.now() }; };
    this.id = null; const h = (n) => (e) => this.ptr?.[n]?.(at(e));
    this.cv.addEventListener('pointerdown', (e) => { if (this.id !== null || e.button) return; e.preventDefault(); this.id = e.pointerId; try { this.cv.setPointerCapture(e.pointerId); } catch {} h('down')(e); });
    this.cv.addEventListener('pointermove', (e) => { if (this.id === null) return h('hover')(e); if (e.pointerId === this.id) h('move')(e); });
    this.cv.addEventListener('pointerup', (e) => { if (e.pointerId !== this.id) return; this.id = null; h('up')(e); });
    this.cv.addEventListener('pointercancel', (e) => { if (e.pointerId !== this.id) return; this.id = null; h('cancel')(e); });
    this.cv.addEventListener('contextmenu', (e) => e.preventDefault());
    const loop = () => { this.raf = requestAnimationFrame(loop); if (this.draw) { this.c.setTransform(this.d, 0, 0, this.d, 0, 0); this.c.clearRect(0, 0, this.w, this.h); this.draw(this.c, this.w, this.h); } }; loop();
  }
  fit() { const r = this.host.getBoundingClientRect(); this.d = Math.min(2.5, devicePixelRatio || 1); this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); this.cv.width = Math.round(this.w * this.d); this.cv.height = Math.round(this.h * this.d); this.resized?.(); }
  end() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.cv.remove(); this.draw = this.ptr = null; }
}
// Replays a path the server recorded at 60 Hz, in step with server time. dim = numbers per sample.
export class Replay {
  constructor(m, dim, scale) { Object.assign(this, { p: m.path, dim, k: 1 / scale, t0: m.t0, ms: m.ms, sounds: m.sounds ?? [], si: 0, n: m.path.length / dim }); }
  f(now) { return Math.max(0, (now - this.t0) * 0.06); }
  done(now) { return this.f(now) >= this.n - 1; }
  at(f) { const i = Math.max(0, Math.min(this.n - 1, Math.floor(f))), j = Math.min(this.n - 1, i + 1), u = Math.min(1, Math.max(0, f - i)), o = []; for (let d = 0; d < this.dim; d++) o.push((this.p[i * this.dim + d] * (1 - u) + this.p[j * this.dim + d] * u) * this.k); return o; }
  tail(now, n = 16) { const f = this.f(now), o = []; for (let i = n; i >= 0; i--) if (f - i >= 0) o.push(this.at(f - i)); return o; }
  noise(now, vol = 1) { playSounds(this, now, vol); }
}
export function playSounds(r, now, vol = 1) { const t = now - r.t0; while (r.si < r.sounds.length && r.sounds[r.si][0] <= t) { const [at, k, v] = r.sounds[r.si++]; if (t - at < 250) sfx.play(k, v * vol); } }
export const text = (c, s, x, y, size, color = C.chalk, { font = BLACK, align = 'center', base = 'middle', weight = '' } = {}) => { c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = base; c.fillStyle = color; c.fillText(s, x, y); };
export const disc = (c, x, y, r, f, s, w) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// A flick: how far (in stage heights) and which way, with a time limit so it stays a throw and not a careful drag.
export function flick(a, b, h) { const dx = b.x - a.x, dy = a.y - b.y, len = Math.hypot(dx, dy) / Math.min(h, 760); if (dy < 24 || len < 0.09) return null; if (b.t - a.t > 1100) return 'slow'; return { a: Math.atan2(dx, dy), p: clamp((len - 0.12) / 0.5, 0, 1) }; }
// The strip that shows how hard the last throws were, so you can correct the next one.
export function gauge(c, x, y0, y1, past, live) {
  c.fillStyle = C.slab2; c.fillRect(x - 3, y0, 6, y1 - y0); const at = (p) => y1 - (y1 - y0) * p;
  past.forEach((q, i) => { c.globalAlpha = 0.35 + 0.65 * (i + 1) / past.length; c.fillStyle = q.hit ? C.lime : C.dim; c.fillRect(x - 9, at(q.p) - 2, 18, 4); }); c.globalAlpha = 1;
  if (live != null) { c.fillStyle = C.chalk; c.fillRect(x - 12, at(live) - 3, 24, 6); }
}
// Pinhole camera for the two 3D games.
export function camera(w, h, { y, z, pitch, fov, cx = 0.5, cy = 0.5 }) {
  const f = Math.min(h, w * 1.75) * fov, s = Math.sin(pitch), k = Math.cos(pitch);
  return (X, Y, Z) => { const dy = Y - y, dz = Z - z, d = Math.max(0.05, dz * k - dy * s), u = dy * k + dz * s; return [w * cx + X * f / d, h * cy - u * f / d, f / d]; };
}
