import { SEA, shipCells, fleetOk, randomFleet } from '../../shared/geometry.js';
const N = SEA.N, TOTAL = SEA.FLEET.reduce((a, b) => a + b);
export class Sea {
  constructor(ctx) { this.c = ctx; this.fleet = [randomFleet(ctx.rng), randomFleet(ctx.rng)]; this.set = [false, false]; this.shots = [new Map(), new Map()]; this.phase = 'place'; this.turn = ctx.rng() < 0.5 ? 0 : 1; this.note = ''; }
  start() { for (const s of [0, 1]) this.c.to(s, { e: 'place', s: this.snapshot(s) }); this.c.clock(null, 35, () => this.begin()); }
  hits(s) { return [...this.shots[s].values()].filter(Boolean).length; }
  score() { return [this.hits(0), this.hits(1)]; }
  sunk(by) { return this.fleet[1 - by].filter((f) => shipCells(f).every((c) => this.shots[by].get(c))); }
  // `seat` gets its own fleet, plus only the enemy ships it has already sunk
  snapshot(seat) { const o = 1 - seat; return { phase: this.phase, turn: this.turn, note: this.note, fleet: this.fleet[seat], set: this.set[seat], theyset: this.set[o], mine: [...this.shots[seat]], theirs: [...this.shots[o]], sunk: this.sunk(seat), end: this.phase === 'done' ? this.fleet[o] : null }; }
  sync() { for (const s of [0, 1]) this.c.to(s, { e: 'state', s: this.snapshot(s) }); }
  begin() { this.phase = 'fire'; this.next(this.turn); }
  next(t, note = '') { this.turn = t; this.note = note; this.busy = false; this.sync(); this.c.clock(t, 15, () => { if (!this.c.strike(t)) this.next(1 - t, 'Ran out of time'); }); }
  input(seat, m) {
    if (this.phase === 'place' && m.k === 'fleet' && !this.set[seat]) {
      if (!fleetOk(m.ships)) return;
      this.fleet[seat] = m.ships.map((s, i) => ({ x: s.x, y: s.y, v: !!s.v, len: SEA.FLEET[i] })); this.c.active(seat);
      if (m.ready) { this.set[seat] = true; this.c.to(1 - seat, { e: 'theyset' }); if (this.set[1 - seat]) { this.c.clock(null); this.c.after(500, () => this.begin()); } }
      return;
    }
    if (this.phase !== 'fire' || m.k !== 'fire' || seat !== this.turn || this.busy || !Number.isInteger(m.c) || m.c < 0 || m.c >= N * N || this.shots[seat].has(m.c)) return;
    this.c.active(seat); this.busy = true; this.c.clock(null);
    const ship = this.fleet[1 - seat].find((f) => shipCells(f).includes(m.c)); this.shots[seat].set(m.c, !!ship);
    const down = ship && shipCells(ship).every((c) => this.shots[seat].get(c));
    this.c.all({ e: 'fire', by: seat, c: m.c, hit: !!ship, sunk: down ? ship : null, t0: this.c.now() + 60 });
    this.c.after(ship ? 900 : 1050, () => {
      if (this.hits(seat) === TOTAL) { this.phase = 'done'; this.sync(); return this.c.after(900, () => this.c.end(seat, 'Sank the whole fleet')); }
      this.next(ship ? seat : 1 - seat, down ? 'Ship sunk. Fire again' : ship ? 'Hit. Fire again' : '');
    });
  }
}
