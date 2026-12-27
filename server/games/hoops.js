import { HOOP, hoopX } from '../../shared/geometry.js';
import { ok, clamp } from './util.js';
const { Y, Z, R, BALL, BOARD_Z, BOARD_W, BOARD_Y0, BOARD_Y1, START, SECONDS, COOLDOWN } = HOOP, G = 9.8, DT = 1 / 480;

export function shoot(angle, power, tStart) {
  const sp = 6.35 + 2.1 * power, el = 62 * Math.PI / 180, yaw = angle * 0.32;
  let [x, y, z] = START, vx = sp * Math.cos(el) * Math.sin(yaw), vy = sp * Math.sin(el), vz = sp * Math.cos(el) * Math.cos(yaw);
  const path = [], sounds = []; let made = false, touched = false, t = 0, quiet = 0;
  for (let i = 0; t < 2.6; i++) {
    if (i % 8 === 0) path.push(Math.round(x * 500), Math.round(y * 500), Math.round(z * 500));
    t = i * DT; const hx = hoopX(tStart + t), py = y;
    vy -= G * DT; x += vx * DT; y += vy * DT; z += vz * DT;
    if (y < -0.5) break;
    if (!made) {
      const front = BOARD_Z - BALL; // backboard
      if (z > front && z < BOARD_Z + 0.1 && Math.abs(x - hx) < BOARD_W + BALL * 0.5 && y > BOARD_Y0 - BALL * 0.5 && y < BOARD_Y1 + BALL * 0.5 && vz > 0) { z = front; vz *= -0.62; touched = true; sounds.push([Math.round(t * 1000), 'k', Math.min(1, Math.abs(vz) / 2)]); }
      const dx = x - hx, dz = z - Z, d = Math.hypot(dx, dz) || 1e-6; // rim
      const ex = dx - (dx / d) * R, ey = y - Y, ez = dz - (dz / d) * R, e = Math.hypot(ex, ey, ez);
      if (e < BALL && e > 0) {
        const nx = ex / e, ny = ey / e, nz = ez / e, vn = vx * nx + vy * ny + vz * nz;
        if (vn < 0) { vx -= 1.55 * vn * nx; vy -= 1.55 * vn * ny; vz -= 1.55 * vn * nz; if (-vn > 0.7) touched = true; if (t - quiet > 0.05) { sounds.push([Math.round(t * 1000), 'r', Math.min(1, -vn / 4)]); quiet = t; } }
        x += nx * (BALL - e); y += ny * (BALL - e); z += nz * (BALL - e);
      }
      if (vy < 0 && py >= Y - 0.03 && y < Y - 0.03 && Math.hypot(x - hx, z - Z) < R) { made = true; sounds.push([Math.round(t * 1000), 'n', touched ? 0.6 : 1]); vx *= 0.25; vz *= 0.25; }
    }
  }
  return { path, sounds, made, points: made ? (touched ? 2 : 3) : 0, ms: Math.round((path.length / 3) * 1000 / 60) };
}

export class Hoops {
  constructor(ctx) { this.c = ctx; this.pts = [0, 0]; this.ready = [0, 0]; this.run = [0, 0]; this.over = 0; }
  start() { this.open(SECONDS); }
  score() { return [...this.pts]; }
  snapshot() { return { t0: this.t0, end: this.end, pts: this.pts, over: this.over, note: this.over ? 'Overtime. 12 seconds' : '' }; }
  open(sec) {
    this.t0 = this.c.now() + 3000 - (this.over ? 30000 : 0); // overtime starts at full hoop speed
    const go = this.over ? this.c.now() + 3000 : this.t0;
    this.go = go; this.end = go + sec * 1000; this.live = true;
    this.c.all({ e: 'tip', s: this.snapshot(), go });
    this.c.clock(null, (this.end - this.c.now()) / 1000, () => this.c.after(2700, () => this.close())); // shots already in the air still count
  }
  input(seat, m) {
    const now = this.c.now();
    if (m.k !== 'shoot' || !ok(m.a) || !ok(m.p) || !this.live || now < this.go || now > this.end + 60 || now < this.ready[seat]) return;
    this.c.active(seat); this.ready[seat] = now + COOLDOWN - 60; // small allowance for jitter
    const t0 = now + 60, r = shoot(clamp(m.a, -1.2, 1.2), clamp(m.p, 0, 1), (t0 - this.t0) / 1000);
    this.c.all({ e: 'shot', by: seat, path: r.path, sounds: r.sounds, ms: r.ms, points: r.points, t0 });
    const at = r.sounds.find((s) => s[1] === 'n')?.[0] ?? r.ms;
    this.c.after(at + 60, () => { if (r.made) { this.pts[seat] += r.points; this.run[seat]++; } else this.run[seat] = 0; this.c.all({ e: 'pts', by: seat, pts: this.pts, points: r.points, run: this.run[seat] }); });
  }
  close() {
    this.live = false; const [a, b] = this.pts;
    if (a !== b) return this.c.end(a > b ? 0 : 1, this.over ? 'Won in overtime' : 'Most points at the buzzer');
    if (this.over >= 2) return this.c.end(null, 'Level after two overtimes');
    this.over++; this.open(12);
  }
}
