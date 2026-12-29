// Pet battle, live. Players send what they press; this decides what lands.
import { MOVES, FIGHT as F, DROPS, hpOf, hitOf } from '../../shared/pets.js';
const LAG = 45; // a press may arrive this much early and still count, so a shaky connection does not eat it
export class Pets {
  constructor(ctx, powers = [1, 1]) { const z = (v) => [v, v], t = ctx.now(); Object.assign(this, { c: ctx, power: powers, max: powers.map(hpOf), rage: z(0), stam: [{ v: 100, t }, { v: 100, t }], combo: z(0), hitAt: z(0), stun: z(0), safe: z(0), counter: z(0), bolt: z(0), last: z(0), wind: [null, null], cool: [{}, {}], drops: new Map(), n: 0, over: false }); this.hp = [...this.max]; }
  start() {
    this.go = this.c.now() + 1700; this.end = this.go + F.secs * 1000; this.last = [this.go, this.go]; this.c.all({ e: 'tip', go: this.go, end: this.end });
    this.c.after(1700, () => { this.c.clock(null, F.secs, () => this.finish()); this.beat(); this.nextDrop(4500); this.c.after((F.secs - F.rush) * 1000, () => this.c.all({ e: 'rush' })); });
  }
  score() { return this.hp.map((h) => Math.max(0, Math.ceil(h))); }
  stamina(s) { const q = this.stam[s], t = this.c.now(); q.v = Math.min(100, q.v + (t - q.t) / 1000 * F.regen); q.t = t; return q.v; }
  view() { return { hp: this.hp.map((h) => Math.max(0, Math.round(h * 100) / 100)), rage: this.rage.map(Math.round), stam: [0, 1].map((s) => Math.round(this.stamina(s))), combo: [...this.combo] }; }
  snapshot() { return { ...this.view(), max: this.max, power: this.power, go: this.go, end: this.end, drops: [...this.drops.values()] }; }
  tell(m) { this.c.all({ ...m, v: this.view() }); }

  // standing still costs health, so nobody can hide
  beat() { this.c.after(F.idleEvery, () => { if (this.over) return; const t = this.c.now(); for (const s of [0, 1]) if (t - this.last[s] > F.idleAfter && t > this.stun[s]) { this.hp[s] -= F.idleHit; this.tell({ e: 'idle', by: s, dmg: F.idleHit }); } if (!this.check()) this.beat(); }); }
  nextDrop(ms) { this.c.after(ms, () => { if (this.over) return; const r = this.c.rng, kinds = Object.keys(DROPS), d = { id: ++this.n, kind: kinds[Math.floor(r() * kinds.length)], x: 0.16 + r() * 0.68, y: 0.12 + r() * 0.5 }; this.drops.set(d.id, d); this.c.all({ e: 'drop', ...d }); this.c.after(F.drop, () => { if (this.drops.delete(d.id)) this.c.all({ e: 'gone', id: d.id }); }); this.nextDrop(4200 + r() * 2600); }); }

  input(s, m) {
    const t = this.c.now(); if (this.over || !this.go || t < this.go - LAG) return;
    if (m.k === 'grab') { const d = this.drops.get(m.id); if (!d) return; this.drops.delete(d.id); this.act(s, t); if (d.kind === 'heart') this.hp[s] = Math.min(this.max[s], this.hp[s] + 10); if (d.kind === 'star') this.rage[s] = Math.min(100, this.rage[s] + 40); if (d.kind === 'bolt') this.bolt[s] = t + F.bolt; return this.tell({ e: 'took', by: s, id: d.id, kind: d.kind }); }
    if (m.k !== 'move' || !Object.hasOwn(MOVES, m.m)) return; const k = m.m, M = MOVES[k];
    if (t < this.stun[s] - LAG || this.wind[s] || t < (this.cool[s][k] ?? 0) - LAG || this.stamina(s) < M.cost - 1 || (k === 'mega' && this.rage[s] < 100)) return;
    this.stam[s].v = Math.max(0, this.stam[s].v - M.cost); this.cool[s][k] = Math.max(t, this.cool[s][k] ?? 0) + M.cool; this.act(s, t);
    if (k === 'dodge') { this.safe[s] = t + M.safe; return this.tell({ e: 'dodge', by: s }); }
    if (k === 'jab') return this.strike(s, 'jab', t);
    if (k === 'mega') this.rage[s] = 0;
    const w = this.wind[s] = { k }; this.tell({ e: 'wind', by: s, k, ms: M.wind }); this.c.after(M.wind, () => { if (this.over || this.wind[s] !== w) return; this.wind[s] = null; this.strike(s, k, this.c.now()); });
  }
  act(s, t) { this.last[s] = t; this.c.active(s); }
  strike(s, k, t) {
    const o = 1 - s, away = t < this.safe[o], big = k !== 'jab'; let res = 'hit', d = MOVES[k].dmg * hitOf(this.power[s]) * (0.92 + this.c.rng() * 0.16);
    if (away && k !== 'mega') { this.combo[s] = 0; if (big) { this.counter[o] = t + F.counter; this.stun[s] = t + F.stun; this.rage[o] = Math.min(100, this.rage[o] + 20); } return this.tell({ e: 'miss', by: s, k }); }
    if (away) { d /= 2; res = 'half'; }
    if (t - this.hitAt[s] > F.combo) this.combo[s] = 0; this.combo[s]++; this.hitAt[s] = t; d *= 1 + Math.min(F.comboMax, this.combo[s] - 1) * F.comboUp;
    if (t < this.counter[s]) { d *= big ? 1.6 : 4; this.counter[s] = 0; res = 'crit'; }
    if (t < this.bolt[s]) d *= 2; if (t > this.end - F.rush * 1000) d *= 2;
    this.hp[o] -= d; this.rage[s] = Math.min(100, this.rage[s] + d * 1.5); this.rage[o] = Math.min(100, this.rage[o] + d * 1.1);
    if (big) { this.stun[o] = t + F.stun; this.combo[o] = 0; if (this.wind[o]?.k === 'smash') this.wind[o] = null; }
    this.tell({ e: 'hit', by: s, k, dmg: Math.round(d * 100) / 100, res }); this.check();
  }
  check() { if (this.over || this.hp.every((h) => h > 0)) return this.over; this.over = true; this.c.clock(null); const out = this.hp.map((h) => h <= 0), w = out[0] && out[1] ? null : out[0] ? 1 : 0; this.tell({ e: 'ko', w }); this.c.after(2600, () => this.c.end(w, w === null ? 'Both pets fell at once' : 'Knockout')); return true; }
  finish() { if (this.over) return; this.over = true; const p = this.hp.map((h, i) => h / this.max[i]), w = Math.abs(p[0] - p[1]) < 0.001 ? null : p[0] > p[1] ? 0 : 1; this.tell({ e: 'time', w }); this.c.after(1800, () => this.c.end(w, w === null ? 'Time, dead even' : 'Time, most health left')); }
}
