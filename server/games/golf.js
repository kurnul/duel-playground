import { COURSES, BALL_R, CUP_R, MAX_SPEED, moverAt, inPoly, wallSegs } from '../../shared/courses.js';
import { ok, clamp } from './util.js';
const DT = 1 / 240, CAP = 7, HOLES = 3, LIMIT = 50;

export function putt(course, from, angle, power, tStart) {
  const segs = wallSegs(course), zones = course.zones ?? [], movers = course.movers ?? [];
  let [x, y] = from, vx = Math.cos(angle) * MAX_SPEED * power, vy = Math.sin(angle) * MAX_SPEED * power, t = 0;
  const path = [], sounds = []; let result = 'rest';
  const bounce = (s, wx = 0, wy = 0) => {
    const [x1, y1, x2, y2] = s, ex = x2 - x1, ey = y2 - y1, u = clamp(((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey), 0, 1);
    const px = x1 + ex * u, py = y1 + ey * u, dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
    if (d >= BALL_R || d === 0) return;
    const nx = dx / d, ny = dy / d; x += nx * (BALL_R - d); y += ny * (BALL_R - d);
    const vn = (vx - (wx ? wx(px, py) : 0)) * nx + (vy - (wy ? wy(px, py) : 0)) * ny;
    if (vn < 0) { vx -= 1.78 * vn * nx; vy -= 1.78 * vn * ny; if (-vn > 5 && sounds.length < 60) sounds.push([Math.round(t * 1000), 'w', Math.min(1, -vn / 110)]); }
  };
  for (let i = 0; t < 12; i++) {
    if (i % 4 === 0) path.push(Math.round(x * 50), Math.round(y * 50));
    t = i * DT;
    let fr = 27; let pushed = false;
    for (const z of zones) if (inPoly(z.poly, x, y)) {
      if (z.kind === 'water') { result = 'water'; break; }
      if (z.kind === 'sand') fr = 125;
      if (z.kind === 'ramp') { vx += z.ax * DT; vy += z.ay * DT; pushed = true; }
    }
    if (result === 'water') { sounds.push([Math.round(t * 1000), 'd', 1]); break; }
    const sp = Math.hypot(vx, vy), n = Math.max(0, sp - fr * DT);
    if (sp > 0) { vx *= n / sp; vy *= n / sp; }
    x += vx * DT; y += vy * DT;
    for (const s of segs) bounce(s);
    for (const m of movers) {
      const at = moverAt(m, tStart + t), nx = moverAt(m, tStart + t + 0.01);
      if (m.kind === 'spin') { for (const s of at.segs) bounce(s, (px, py) => -m.w * (py - m.y), (px, py) => m.w * (px - m.x)); }
      else { const wx = (nx.x - at.x) * 100, wy = (nx.y - at.y) * 100; for (const s of at.segs) bounce(s, () => wx, () => wy); }
    }
    const cx = course.cup[0] - x, cy = course.cup[1] - y, cd = Math.hypot(cx, cy);
    if (cd < CUP_R) {
      if (n < 78 && cd < CUP_R * (n < 40 ? 0.95 : 0.7)) { result = 'cup'; sounds.push([Math.round(t * 1000), 'h', 1]); path.push(Math.round(course.cup[0] * 50), Math.round(course.cup[1] * 50)); break; }
      if (n < 130) { vx += cx * 34 * DT * 6; vy += cy * 34 * DT * 6; }      // lips round the edge
    }
    if (n < 0.8 && !pushed) { // at rest, unless a moving obstacle is about to sweep it
      vx = vy = 0;
      if (!movers.some((m) => Math.hypot(x - m.x, y - m.y) < (m.kind === 'spin' ? m.len : m.dx + m.w / 2) + BALL_R + 0.3)) break;
    }
  }
  return { path, sounds, result, end: [x, y], ms: Math.round((path.length / 2) * 1000 / 60) };
}

export class Golf {
  constructor(ctx) {
    this.c = ctx; const ids = COURSES.map((_, i) => i);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(ctx.rng() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    this.holes = ids.slice(0, HOLES + 1); this.n = 0; this.cards = [[], []]; this.p = [];
  }
  start() { this.open(); }
  get course() { return COURSES[this.holes[this.n]]; }
  total(s) { return this.cards[s].reduce((a, b) => a + b, 0); }
  score() { return [0, 1].map((s) => this.total(s) + (this.live ? this.p[s].strokes : 0)); }
  snapshot() { return { hole: this.n, holes: HOLES, course: this.holes[this.n], t0: this.t0, cards: this.cards, p: this.p.map((q) => ({ at: q.at, strokes: q.strokes, done: q.done, busy: q.until > this.c.now() })), note: this.n >= HOLES ? 'Playoff hole. Faster finish breaks a tie' : '' }; }
  open() {
    this.live = true; this.t0 = this.c.now() + 700;
    this.p = [0, 1].map(() => ({ at: [...this.course.tee], strokes: 0, done: false, until: 0, doneAt: 0 }));
    this.c.all({ e: 'hole', s: this.snapshot() });
    this.c.clock(null, LIMIT, () => this.close());
  }
  input(seat, m) {
    if (!this.live || !ok(m.a) || !ok(m.p)) return;
    if (m.k === 'aim') return this.c.to(1 - seat, { e: 'aim', a: m.a, p: clamp(m.p, 0, 1) }, true);
    const q = this.p[seat], now = this.c.now();
    if (m.k !== 'putt' || q.done || now < q.until || now < this.t0 || m.p < 0.02) return;
    this.c.active(seat);
    const t0 = now + 70, r = putt(this.course, q.at, m.a, clamp(m.p, 0, 1), (t0 - this.t0) / 1000), hole = this.n;
    q.strokes += r.result === 'water' ? 2 : 1; q.until = t0 + r.ms + 40;
    const back = q.at; if (r.result === 'rest') q.at = r.end; else if (r.result === 'cup') q.at = [...this.course.cup];
    if (r.result === 'cup' || q.strokes >= CAP) { q.done = true; q.doneAt = q.until; q.strokes = Math.min(q.strokes, CAP); }
    this.c.all({ e: 'putt', by: seat, path: r.path, sounds: r.sounds, ms: r.ms, result: r.result, back, strokes: q.strokes, done: q.done, t0 });
    if (this.p.every((k) => k.done)) this.c.after(Math.max(...this.p.map((k) => k.until)) - now + 1100, () => { if (hole === this.n && this.live) this.close(); });
  }
  close() {
    this.c.clock(null); this.live = false;
    const fast = this.p.map((q) => (q.done ? q.doneAt : Infinity));
    this.p.forEach((q, s) => this.cards[s].push(q.done ? q.strokes : CAP));
    const [a, b] = [this.total(0), this.total(1)];
    if (this.n + 1 < HOLES) { this.n++; return this.c.after(300, () => this.open()); }
    if (a !== b) return this.c.end(a < b ? 0 : 1, this.n >= HOLES ? 'Won the playoff hole' : 'Fewest strokes');
    if (this.n < HOLES) { this.n++; return this.c.after(300, () => this.open()); }
    if (Math.abs(fast[0] - fast[1]) < 1 || fast[0] === fast[1]) return this.c.end(null, 'Tied the playoff');
    this.c.end(fast[0] < fast[1] ? 0 : 1, 'Faster on the playoff hole');
  }
}
