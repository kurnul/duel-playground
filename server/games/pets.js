// Pet battle. Both sides pick a move in secret, then both moves happen at once.
import { MOVES, STARS, ROUNDS, PICK, hpOf, hitOf } from '../../shared/pets.js';
export class Pets {
  constructor(ctx, powers = [1, 1]) { this.c = ctx; this.power = powers; this.max = powers.map(hpOf); this.hp = [...this.max]; this.stars = [0, 0]; this.pick = [null, null]; this.round = 0; this.open = false; }
  start() { this.next(); }
  score() { return this.hp.map((h) => Math.max(0, Math.round(h))); }
  // the other side only ever learns that you have picked, never what
  snapshot(s) { return { hp: this.score(), max: this.max, stars: [...this.stars], power: this.power, round: this.round, open: this.open, mine: this.pick[s], locked: this.pick.map(Boolean) }; }
  next() { this.round++; this.pick = [null, null]; this.open = true; for (const s of [0, 1]) this.c.to(s, { e: 'round', s: this.snapshot(s) }); this.c.clock(null, PICK, () => this.late()); }
  late() { this.open = false; for (const s of [0, 1]) if (!this.pick[s]) { if (this.c.strike(s)) return; this.pick[s] = 'guard'; } this.clash(); }
  input(s, m) {
    if (!this.open || m.k !== 'move' || this.pick[s] || !Object.hasOwn(MOVES, m.m) || (m.m === 'mega' && this.stars[s] < STARS)) return;
    this.pick[s] = m.m; this.c.active(s); this.c.all({ e: 'locked', by: s });
    if (this.pick[0] && this.pick[1]) { this.open = false; this.c.clock(null); this.clash(); }
  }
  clash() {
    const mv = this.pick, dmg = [0, 0], heal = [0, 0], tag = ['', ''], roll = () => 0.9 + this.c.rng() * 0.2;
    for (const s of [0, 1]) { const o = 1 - s, up = hitOf(this.power[s]);
      if (mv[s] === 'pounce') { if (mv[o] === 'guard') { dmg[s] += 10 * hitOf(this.power[o]) * roll(); tag[o] = 'Blocked!'; } else { dmg[o] += 17 * up * roll(); this.stars[s] = Math.min(STARS, this.stars[s] + 1); } }
      if (mv[s] === 'mega') { this.stars[s] = 0; dmg[o] += (mv[o] === 'guard' ? 20 : 36) * up * roll(); tag[s] = 'MEGA!'; }
      if (mv[s] === 'treat') { heal[s] = 8; this.stars[s] = Math.min(STARS, this.stars[s] + 1); tag[s] = 'Yum!'; }
    }
    for (const s of [0, 1]) { dmg[s] = Math.round(dmg[s]); this.hp[s] = Math.min(this.max[s], this.hp[s] + heal[s]) - dmg[s]; }
    const out = this.hp.map((h) => h <= 0), end = out[0] || out[1] || this.round >= ROUNDS;
    this.c.all({ e: 'clash', moves: [...mv], dmg, heal, tag, hp: this.score(), stars: [...this.stars], round: this.round, end });
    this.c.after(end ? 2700 : 2100, () => { if (!end) return this.next();
      const part = this.hp.map((h, i) => Math.max(0, h) / this.max[i]), w = Math.abs(part[0] - part[1]) < 0.001 ? null : part[0] > part[1] ? 0 : 1;
      this.c.end(w, out[0] && out[1] ? 'Both pets fell at once' : out[0] || out[1] ? 'Knockout' : w === null ? 'Out of rounds, dead even' : 'Out of rounds, most health left'); });
  }
}
