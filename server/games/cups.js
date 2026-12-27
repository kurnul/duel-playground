import { CUPS, RACKS } from '../../shared/geometry.js';
import { ok, clamp } from './util.js';
const { HALF, Z0, Z1, TOP, R, BASE, BALL, START } = CUPS, G = 9.8, DT = 1 / 480;

// A throw is a sideways angle and a power; the arc is fixed at 50 degrees.
export function toss(cups, angle, power) {
  const sp = 3.75 + 1.35 * power, el = 50 * Math.PI / 180, yaw = angle * 0.32;
  let [x, y, z] = START, vx = sp * Math.cos(el) * Math.sin(yaw), vy = sp * Math.sin(el), vz = sp * Math.cos(el) * Math.cos(yaw);
  const path = [], sounds = []; let hit = null, t = 0;
  for (let i = 0; t < 3.2; i++) {
    if (i % 8 === 0) path.push(Math.round(x * 1000), Math.round(y * 1000), Math.round(z * 1000));
    t = i * DT; vy -= G * DT; x += vx * DT; y += vy * DT; z += vz * DT;
    if (y < -0.6) break;
    if (y < TOP + BALL) for (const c of cups) {
      if (!c.on) continue;
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1e-6;
      if (d > R + BALL) continue;
      if (y < TOP - 0.01 && d < R - BALL * 0.35) { hit = c.id; break; }
      const nx0 = dx / d, nz0 = dz / d;
      if (y < TOP) { // side of the cup (or just inside the lip)
        const wall = BASE + (R - BASE) * (Math.max(0, y) / TOP);
        if (d > wall && d < wall + BALL) { const vn = vx * nx0 + vz * nz0; if (vn < 0) { vx -= 1.5 * vn * nx0; vz -= 1.5 * vn * nz0; sounds.push([Math.round(t * 1000), 'r', 0.5]); } x = c.x + nx0 * (wall + BALL); z = c.z + nz0 * (wall + BALL); }
        continue;
      }
      const ex = dx - nx0 * R, ey = y - TOP, ez = dz - nz0 * R, e = Math.hypot(ex, ey, ez); // lip
      if (e < BALL && e > 0) {
        const nx = ex / e, ny = ey / e, nz = ez / e, vn = vx * nx + vy * ny + vz * nz;
        if (vn < 0) { vx -= 1.52 * vn * nx; vy -= 1.52 * vn * ny; vz -= 1.52 * vn * nz; sounds.push([Math.round(t * 1000), 'r', 0.8]); }
        x += nx * (BALL - e); y += ny * (BALL - e); z += nz * (BALL - e);
      }
    }
    if (hit !== null) { sounds.push([Math.round(t * 1000), 's', 1]); const c = cups.find((k) => k.id === hit); path.push(Math.round(c.x * 1000), Math.round(TOP * 500), Math.round(c.z * 1000)); break; }
    if (y < BALL && vy < 0 && Math.abs(x) < HALF && z > Z0 && z < Z1) { y = BALL; vy *= -0.7; vx *= 0.88; vz *= 0.88; sounds.push([Math.round(t * 1000), 'b', Math.min(1, vy / 3)]); if (vy < 0.25) break; }
  }
  return { path, sounds, hit, ms: Math.round((path.length / 3) * 1000 / 60) };
}
const setRack = (n) => RACKS[n].map(([x, z], i) => ({ id: i, x, z, on: true }));

export class Cups {
  constructor(ctx) { this.c = ctx; this.racks = [setRack(6), setRack(6)]; this.turn = this.first = ctx.rng() < 0.5 ? 0 : 1; this.balls = 2; this.made = 0; this.cleared = null; this.over = 0; this.busy = false; this.sunk = [0, 0]; this.note = ''; }
  start() { this.next(this.turn); }
  left(seat) { return this.racks[seat].filter((c) => c.on).length; }   // cups `seat` still has to hit
  score() { return [...this.sunk]; }
  snapshot() { return { racks: this.racks.map((r) => r.map((c) => [c.id, c.x, c.z, c.on ? 1 : 0])), turn: this.turn, balls: this.balls, note: this.note, last: this.cleared !== null, over: this.over, sunk: this.sunk }; }
  next(turn, note = '') { this.turn = turn; this.balls = 2; this.made = 0; this.ready(note); }
  ready(note = '') { this.busy = false; this.note = note; this.c.all({ e: 'turn', s: this.snapshot() }); this.c.clock(this.turn, 14, () => { if (!this.c.strike(this.turn)) this.used(false); }); }
  input(seat, m) {
    if (seat !== this.turn || this.busy || m.k !== 'throw' || !ok(m.a) || !ok(m.p)) return;
    this.c.active(seat); this.c.clock(null); this.busy = true;
    const rack = this.racks[seat], r = toss(rack, clamp(m.a, -1.2, 1.2), clamp(m.p, 0, 1));
    this.c.all({ e: 'throw', by: seat, ...r, t0: this.c.now() + 70 });
    this.c.after(r.ms + 500, () => { if (r.hit !== null) { rack.find((c) => c.id === r.hit).on = false; this.sunk[seat]++; } this.used(r.hit !== null); });
  }
  used(hit) {
    const s = this.turn, o = 1 - s;
    this.balls--; if (hit) this.made++;
    const n = this.left(s);
    if (n === 0) {
      if (this.cleared === o) return this.overtime();
      if (s === this.first) { this.cleared = s; return this.next(o, 'Last turn. Clear the table to stay alive'); } // whoever went second gets equal turns
      return this.c.end(s, 'Cleared every cup');
    }
    if (this.balls > 0) return this.ready();
    if (this.made === 2) { this.tighten(s); return this.next(s, 'Both in. Go again'); }
    if (this.cleared === o) return this.c.end(o, 'Cleared every cup');
    this.tighten(s); this.next(o);
  }
  tighten(s) { const n = this.left(s); if (!this.over && this.racks[s].length > n && (n === 3 || n === 1)) this.racks[s] = setRack(n); }
  overtime() {
    if (++this.over > 3) return this.c.end(null, 'Even after overtime');
    this.cleared = null; this.racks = [setRack(3), setRack(3)]; this.first = 1 - this.first; this.next(this.first, 'Overtime. Three cups each');
  }
}
