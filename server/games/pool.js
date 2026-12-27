// 8-ball. The client sends an angle, power and spin; everything that happens after that is decided here.
import { POOL, POCKETS, CUSHIONS } from '../../shared/geometry.js';
const { W, H, R, HEAD, FOOT, MAX } = POOL;
const DT = 1 / 300, SLIDE = 190, ROLL = 27, CUSHION_E = 0.86, BALL_E = 0.965;
const SEGS = CUSHIONS.flatMap((c) => c.slice(1).map((p, i) => [c[i][0], c[i][1], p[0], p[1]]));

export function rack(rng) {
  const solids = [1, 2, 3, 4, 5, 6, 7], stripes = [9, 10, 11, 12, 13, 14, 15];
  const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  mix(solids); mix(stripes);
  const order = Array(15).fill(0);
  order[4] = 8; order[10] = solids.pop(); order[14] = stripes.pop();
  const rest = mix([...solids, ...stripes]);
  for (let i = 0; i < 15; i++) if (!order[i]) order[i] = rest.pop();
  const balls = [{ id: 0, x: HEAD, y: H / 2, on: true }];
  let k = 0;
  for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) balls.push({ id: order[k++], x: FOOT + r * R * 1.745, y: H / 2 + (i - r / 2) * (R * 2 + 0.05), on: true });
  return balls.sort((a, b) => a.id - b.id);
}

// Runs a shot to rest. `balls` is updated in place. Returns the path of every ball that moved, sampled at 60 Hz.
export function simulate(balls, angle, power, side = 0, vert = 0) {
  const b = balls.map((q) => ({ ref: q, id: q.id, x: q.x, y: q.y, vx: 0, vy: 0, rx: 0, ry: 0, e: 0, on: q.on, moved: false }));
  const cue = b[0], v0 = 22 + (MAX - 22) * power ** 1.35;
  cue.vx = Math.cos(angle) * v0; cue.vy = Math.sin(angle) * v0;
  cue.rx = cue.vx * (0.25 + vert * 1.05); cue.ry = cue.vy * (0.25 + vert * 1.05); cue.e = side * v0 * 0.32;
  const out = { first: null, potted: [], rails: 0, sounds: [], paths: {}, frames: 0 };
  const live = b.filter((q) => q.on);
  const snd = (k, t, s) => { if (out.sounds.length < 160) out.sounds.push([Math.round(t * 1000), k, Math.round(Math.min(1, s) * 100) / 100]); };
  let t = 0, step = 0;
  const sample = (f) => { for (const q of b) if (q.moved) { const p = (out.paths[q.id] ??= { s: Math.max(0, f - 1), p: [Math.round(q.ref.x * 20), Math.round(q.ref.y * 20)] }); if (q.on || !p.end) p.p.push(Math.round(q.x * 20), Math.round(q.y * 20)); if (!q.on) p.end = true; } out.frames = f; };
  for (; t < 22; step++) {
    t = step * DT;
    let any = false;
    for (const q of live) {
      if (!q.on) continue;
      const sp = Math.hypot(q.vx, q.vy);
      if (sp === 0 && q.rx === 0 && q.ry === 0) continue;
      any = true; q.moved = true;
      const sx = q.vx - q.rx, sy = q.vy - q.ry, s = Math.hypot(sx, sy);
      if (s > 3) { const k = Math.min(SLIDE * DT, s * 0.28) / s; q.vx -= sx * k; q.vy -= sy * k; q.rx += sx * k * 2.5; q.ry += sy * k * 2.5; }
      else if (sp > 0) { const n = Math.max(0, sp - ROLL * DT), f = n / sp; q.vx *= f; q.vy *= f; q.rx = q.vx; q.ry = q.vy; if (n < 1.2) q.vx = q.vy = q.rx = q.ry = 0; }
      else q.rx = q.ry = 0;
      q.e *= 1 - 0.6 * DT;
      q.x += q.vx * DT; q.y += q.vy * DT;
    }
    if (!any) break;
    // ball to ball, with the contact point found inside the step so fast cuts stay accurate
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const p = live[i], q = live[j];
      if (!p.on || !q.on) continue;
      let dx = q.x - p.x, dy = q.y - p.y;
      if (dx > 2 * R || dx < -2 * R || dy > 2 * R || dy < -2 * R || dx * dx + dy * dy >= 4 * R * R) continue;
      const vx = q.vx - p.vx, vy = q.vy - p.vy, vv = vx * vx + vy * vy, dv = dx * vx + dy * vy;
      let back = 0;
      if (vv > 1 && dv < 0) { const c = dx * dx + dy * dy - 4 * R * R; back = Math.min(DT, (dv + Math.sqrt(dv * dv - vv * c)) / vv); if (!(back > 0)) back = 0; }
      if (back) { p.x -= p.vx * back; p.y -= p.vy * back; q.x -= q.vx * back; q.y -= q.vy * back; dx = q.x - p.x; dy = q.y - p.y; }
      const dist = Math.hypot(dx, dy) || 1e-6, nx = dx / dist, ny = dy / dist, rel = vx * nx + vy * ny;
      if (rel < 0) {
        const J = -rel * (1 + BALL_E) / 2;
        p.vx -= J * nx; p.vy -= J * ny; q.vx += J * nx; q.vy += J * ny; q.moved = p.moved = true;
        if (p.id === 0 && out.first === null) out.first = q.id;
        if (-rel > 6) snd('c', t, -rel / 300);
      }
      if (back) { p.x += p.vx * back; p.y += p.vy * back; q.x += q.vx * back; q.y += q.vy * back; }
      else { const o = (2 * R - dist) / 2 + 1e-4; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o; }
    }
    for (const q of live) {
      if (!q.on || (q.vx === 0 && q.vy === 0)) continue;
      if (q.x > R && q.x < W - R && q.y > R && q.y < H - R) continue;
      const hole = POCKETS.find((h) => Math.hypot(q.x - h.x, q.y - h.y) < h.r - 0.6);
      if (hole || q.x < -7 || q.x > W + 7 || q.y < -8 || q.y > H + 8) {
        q.on = false; q.vx = q.vy = q.rx = q.ry = 0; if (hole) { q.x = hole.x; q.y = hole.y; }
        out.potted.push(q.id); snd('p', t, 1); continue;
      }
      for (const [x1, y1, x2, y2] of SEGS) {
        const ex = x2 - x1, ey = y2 - y1, u = Math.max(0, Math.min(1, ((q.x - x1) * ex + (q.y - y1) * ey) / (ex * ex + ey * ey)));
        const dx = q.x - (x1 + ex * u), dy = q.y - (y1 + ey * u), dd = Math.hypot(dx, dy);
        if (dd >= R || dd === 0) continue;
        const nx = dx / dd, ny = dy / dd, vn = q.vx * nx + q.vy * ny;
        q.x += nx * (R - dd); q.y += ny * (R - dd);
        if (vn >= 0) continue;
        const tx = -ny, ty = nx, vt = (q.vx * tx + q.vy * ty) * 0.97 + (q.id === 0 ? q.e * 0.5 : 0);
        q.vx = -vn * CUSHION_E * nx + vt * tx; q.vy = -vn * CUSHION_E * ny + vt * ty;
        q.rx = q.rx * 0.2 + q.vx * 0.7; q.ry = q.ry * 0.2 + q.vy * 0.7; q.e *= 0.45;
        if (out.first !== null) out.rails++;
        if (-vn > 8) snd('w', t, -vn / 300);
      }
    }
    if (step % 5 === 4) sample((step + 1) / 5);
  }
  sample(out.frames + 1);
  for (const q of b) { q.ref.x = q.x; q.ref.y = q.y; q.ref.on = q.on; }
  for (const p of Object.values(out.paths)) delete p.end;
  out.ms = Math.round(out.frames * 1000 / 60);
  return out;
}

export class Pool {
  constructor(ctx) {
    this.c = ctx; this.balls = rack(ctx.rng); this.turn = ctx.rng() < 0.5 ? 0 : 1;
    this.groups = [null, null]; this.breaking = true; this.hand = true; this.busy = false; this.note = '';
  }
  start() { this.next(this.turn, 'You break'); }
  left(seat) { const g = this.groups[seat]; return g ? this.balls.filter((b) => b.on && (g === 's' ? b.id > 0 && b.id < 8 : b.id > 8)).length : 7; }
  score() { return [7 - this.left(0), 7 - this.left(1)]; }
  state() { return { balls: this.balls.map((b) => [b.id, +b.x.toFixed(3), +b.y.toFixed(3), b.on ? 1 : 0]), turn: this.turn, groups: this.groups, breaking: this.breaking, hand: this.hand, note: this.note }; }
  snapshot() { return this.state(); }
  next(turn, note = '') { this.turn = turn; this.busy = false; this.note = note; this.c.all({ e: 'turn', s: this.state() }); this.c.clock(turn, 30, () => this.late()); }
  late() { if (this.c.strike(this.turn)) return; this.giveHand(); this.next(1 - this.turn, 'Ran out of time'); }
  giveHand() { this.hand = true; const c = this.balls[0]; if (!c.on) { c.on = true; this.placeNear(HEAD, H / 2); } }
  free(x, y) { return this.balls.every((b) => b.id === 0 || !b.on || Math.hypot(b.x - x, b.y - y) > 2 * R + 0.05); }
  placeNear(x, y) { for (let r = 0; r < 90; r += 2) for (let a = 0; a < 12; a++) { const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (px > R && px < W - R && py > R && py < H - R && this.free(px, py)) { this.balls[0].x = px; this.balls[0].y = py; return; } } }
  input(seat, m) {
    if (seat !== this.turn || this.busy) return;
    if (m.k === 'aim' && ok(m.a) && ok(m.p)) return this.c.to(1 - seat, { e: 'aim', a: m.a, p: clamp(m.p, 0, 1) }, true);
    if (m.k === 'place' && this.hand && ok(m.x) && ok(m.y)) {
      const x = clamp(m.x, R, this.breaking ? HEAD : W - R), y = clamp(m.y, R, H - R);
      if (this.free(x, y)) { this.balls[0].x = x; this.balls[0].y = y; }
      return this.c.all({ e: 'cue', x: this.balls[0].x, y: this.balls[0].y });
    }
    if (m.k === 'shoot' && ok(m.a) && ok(m.p) && m.p > 0.01) this.shoot(seat, m);
  }
  shoot(seat, m) {
    this.c.active(seat); this.c.clock(null); this.busy = true; this.hand = false;
    let sd = ok(m.sx) ? clamp(m.sx, -1, 1) : 0, vt = ok(m.sy) ? clamp(m.sy, -1, 1) : 0;
    const l = Math.hypot(sd, vt); if (l > 1) { sd /= l; vt /= l; }
    const before = this.left(seat), wasBreak = this.breaking, group = this.groups[seat];
    const r = simulate(this.balls, m.a, clamp(m.p, 0, 1), sd, vt);
    this.breaking = false;
    this.c.all({ e: 'shot', by: seat, a: m.a, p: clamp(m.p, 0, 1), paths: r.paths, ms: r.ms, sounds: r.sounds, potted: r.potted, t0: this.c.now() + 90 });
    this.c.after(r.ms + 550, () => this.settle(seat, r, { before, wasBreak, group }));
  }
  settle(seat, r, { before, wasBreak, group }) {
    const other = 1 - seat, kind = (id) => (id === 8 ? '8' : id < 8 ? 's' : 't'), scratch = r.potted.includes(0);
    const clean = group && before === 0;
    let foul = '';
    if (scratch) foul = 'Scratch';
    else if (r.first === null) foul = 'Missed everything';
    else if (!wasBreak && !group && r.first === 8) foul = 'Hit the 8 first';
    else if (group && kind(r.first) !== (clean ? '8' : group)) foul = 'Hit the wrong ball first';
    if (r.potted.includes(8)) {
      if (wasBreak) { const e = this.balls[8]; e.on = true; e.x = FOOT; e.y = H / 2; for (let k = 0; !this.balls.every((b) => b === e || !b.on || Math.hypot(b.x - e.x, b.y - e.y) > 2 * R) && k < 40; k++) e.x += 1; }
      else return clean && !foul ? this.c.end(seat, 'Sank the 8') : this.c.end(other, scratch ? 'Scratched on the 8' : 'Sank the 8 too early');
    }
    const mine = r.potted.filter((id) => id && id !== 8);
    if (!wasBreak && !group && !foul && mine.length) { this.groups[seat] = kind(mine[0]); this.groups[other] = kind(mine[0]) === 's' ? 't' : 's'; }
    if (foul) { this.giveHand(); return this.next(other, foul); }
    const g = this.groups[seat], again = wasBreak ? mine.length > 0 : g ? mine.some((id) => kind(id) === g) : false;
    this.next(again ? seat : other, again ? 'Go again' : '');
  }
}
const ok = (n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 1e4;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
