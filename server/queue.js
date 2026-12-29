// Skill-based matchmaking. Only connected, waiting people are ever in here.
import { GAME_IDS, BOT_WAIT } from '../shared/catalog.js';
import { makeBot, toughFor } from './bots.js';
export class Queue {
  constructor(hub, start) { this.hub = hub; this.startMatch = start; this.list = []; this.t = setInterval(() => this.tick(), 350); this.t.unref(); }
  add(p, wants, first = false) {
    if (!p.ws || p.match || p.bot) return;
    const wait = (p.cool ?? 0) - Date.now(); if (wait > 0) return p.send({ t: 'cooldown', until: p.cool });
    this.remove(p); p.wants = wants;
    this.list.push({ p, wants, since: Date.now(), at: Date.now() - (first ? 12000 : 0) }); p.send({ t: 'queued', at: Date.now(), wants, first }); this.hub.changed();
  }
  remove(p) { const n = this.list.length; this.list = this.list.filter((e) => e.p !== p); if (n !== this.list.length) this.hub.changed(); }
  has(p) { return this.list.some((e) => e.p === p); }
  dodge(p) { const now = Date.now(); p.dodges = [...(p.dodges ?? []).filter((t) => now - t < 6e5), now]; if (p.dodges.length >= 3) p.cool = now + 30000; }
  // the acceptable skill gap starts at 120 and widens the longer someone waits, until anyone will do
  reach(e, now) { const s = (now - e.at) / 1000; return s > 7 ? Infinity : 120 + s * 45; }
  tick() {
    const now = Date.now(); this.list = this.list.filter((e) => e.p.ws && !e.p.match); const l = [...this.list].sort((a, b) => a.at - b.at), used = new Set();
    for (const a of l) {
      if (used.has(a)) continue; let best = null, gap = Infinity;
      for (const b of l) {
        if (b === a || used.has(b) || a.p.user.id === b.p.user.id) continue;
        if (!common(a, b).length || (a.p.stake ?? 0) !== (b.p.stake ?? 0)) continue;
        const g = Math.abs(a.p.user.mmr - b.p.user.mmr), waited = Math.min(now - a.at, now - b.at);
        if (g > Math.max(this.reach(a, now), this.reach(b, now))) continue;
        if (a.p.lastFoe === b.p.user.id && waited < 5000) continue;    // prefer someone new
        if (g < gap) { gap = g; best = b; }
      }
      if (best) { used.add(a); used.add(best); this.pair(a, best); }
      else if (this.hub.bots && now - a.since > BOT_WAIT * 1000) { used.add(a); this.pair(a, { p: makeBot(a.p.user.mmr, a.p.user.power, toughFor(a.p.user)), wants: null }); }
    }
  }
  pair(a, b) {
    this.list = this.list.filter((e) => e !== a && e !== b); let g = common(a, b);
    const fresh = g.filter((x) => x !== a.p.lastGame && x !== b.p.lastGame); if (fresh.length) g = fresh;
    const game = g[Math.floor(Math.random() * g.length)];
    a.p.lastFoe = b.p.user.id; b.p.lastFoe = a.p.user.id; a.p.lastGame = b.p.lastGame = game;
    this.startMatch([a.p, b.p], game); this.hub.changed();
  }
}
const common = (a, b) => GAME_IDS.filter((g) => (!a.wants || a.wants.includes(g)) && (!b.wants || b.wants.includes(g)));
