import { DOTS, boxLines } from '../../shared/geometry.js';
export class Dots {
  constructor(ctx) { this.c = ctx; this.lines = Array(DOTS.LINES).fill(-1); this.boxes = Array(25).fill(-1); this.turn = ctx.rng() < 0.5 ? 0 : 1; this.last = -1; this.note = ''; }
  start() { this.next(this.turn); }
  score() { return [0, 1].map((s) => this.boxes.filter((b) => b === s).length); }
  snapshot() { return { lines: this.lines, boxes: this.boxes, turn: this.turn, last: this.last, note: this.note }; }
  next(t, note = '') { this.turn = t; this.note = note; this.c.all({ e: 'turn', s: this.snapshot() }); this.c.clock(t, 15, () => { if (!this.c.strike(t)) this.next(1 - t, 'Ran out of time'); }); }
  input(seat, m) {
    if (this.done || m.k !== 'line' || seat !== this.turn || !Number.isInteger(m.i) || m.i < 0 || m.i >= DOTS.LINES || this.lines[m.i] !== -1) return;
    this.c.active(seat); this.lines[m.i] = seat; this.last = m.i; const got = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (this.boxes[r * 5 + c] === -1 && boxLines(r, c).every((l) => this.lines[l] !== -1)) { this.boxes[r * 5 + c] = seat; got.push(r * 5 + c); }
    this.c.all({ e: 'line', by: seat, i: m.i, got });
    const [a, b] = this.score();
    if (a + b === 25 || a > 12 || b > 12) { this.done = true; this.c.clock(null); return this.c.after(1000, () => this.c.end(a > b ? 0 : 1, a + b === 25 ? 'Most boxes' : 'More than half the boxes')); }
    this.next(got.length ? seat : 1 - seat, got.length ? 'Go again' : '');
  }
}
