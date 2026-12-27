import { dartScore, sway } from '../../shared/geometry.js';
import { ok, clamp } from './util.js';
const START = 201, ROUNDS = 10;
export class Darts {
  constructor(ctx) { this.c = ctx; this.rem = [START, START]; this.turn = this.first = ctx.rng() < 0.5 ? 0 : 1; this.round = 1; this.darts = []; this.busy = false; this.best = [0, 0]; this.note = ''; }
  start() { this.next(this.turn); }
  score() { return [START - this.rem[0], START - this.rem[1]]; }
  snapshot() { return { rem: this.rem, turn: this.turn, round: this.round, rounds: ROUNDS, darts: this.darts, seed: this.seed, note: this.note, from: this.from }; }
  next(turn, note = '') { this.turn = turn; this.darts = []; this.from = this.rem[turn]; this.ready(note); }
  ready(note = '') { this.busy = false; this.held = 0; this.seed = Math.floor(this.c.rng() * 1e6) / 1000; this.note = note; this.c.all({ e: 'turn', s: this.snapshot() }); this.c.clock(this.turn, 16, () => this.late()); }
  late() { if (!this.c.strike(this.turn)) this.pass('Ran out of time'); }
  input(seat, m) {
    if (seat !== this.turn || this.busy) return;
    if (m.k === 'hold') { this.held = this.c.now(); this.c.to(1 - seat, { e: 'hold' }); return; }
    if (m.k === 'aim' && ok(m.x) && ok(m.y)) return this.c.to(1 - seat, { e: 'aim', x: m.x, y: m.y }, true);
    if (m.k !== 'throw' || !ok(m.x) || !ok(m.y) || !ok(m.h) || !this.held) return;
    // the hold time decides where the hand has drifted to, so it has to match the server's own clock
    const real = this.c.now() - this.held, h = Math.abs(m.h - real) < 350 ? clamp(m.h, 0, 20000) : real;
    this.c.active(seat); this.c.clock(null); this.busy = true;
    const [dx, dy] = sway(this.seed, h), x = clamp(m.x, -230, 230) + dx, y = clamp(m.y, -230, 230) + dy, hit = dartScore(x, y);
    let left = this.rem[seat] - hit.points; const bust = left < 0;
    this.darts.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, ...hit });
    if (bust) this.rem[seat] = this.from; else this.rem[seat] = left;
    this.c.all({ e: 'dart', by: seat, dart: this.darts.at(-1), rem: this.rem, bust, t0: this.c.now() + 60 });
    const turnTotal = this.darts.reduce((n, d) => n + d.points, 0); if (!bust) this.best[seat] = Math.max(this.best[seat], turnTotal);
    this.c.after(bust || this.darts.length === 3 || left === 0 ? 1500 : 850, () => {
      if (!bust && left === 0) return this.c.end(seat, 'Checked out at zero');
      if (bust) return this.pass('Bust. Score goes back');
      if (this.darts.length === 3) return this.pass();
      this.ready();
    });
  }
  pass(note = '') {
    const o = 1 - this.turn;
    if (o === this.first && ++this.round > ROUNDS) { const [a, b] = this.rem; return this.c.end(a === b ? null : a < b ? 0 : 1, a === b ? 'Level after ten rounds' : 'Closest to zero after ten rounds'); }
    this.next(o, note);
  }
}
