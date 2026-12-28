// One live 1v1: load check, countdown, turn clocks, disconnects, result, rematch.
import { randomUUID, randomInt } from 'node:crypto';
import { ENGINES } from './games/index.js';
import { rngFrom } from './games/util.js';
import { publicUser } from './accounts.js';
const LOAD_MS = 10000, VERSUS_MS = 3600, GRACE_MS = 25000, REMATCH_MS = 25000, STRIKES = 2;

export class Match {
  constructor(hub, players, game, rematch = false) {
    Object.assign(this, { hub, players, game, id: randomUUID(), phase: 'load', ready: [false, false], strikes: [0, 0], grace: [GRACE_MS, GRACE_MS], off: [null, null], timers: new Set(), timer: null, again: [false, false], reactAt: [0, 0], foundAt: Date.now(), stake: (() => { const s = (players.find((q) => !q.bot) ?? players[0]).stake ?? 0; return players.some((p) => (p.user.demo ?? Infinity) < s) ? 0 : s; })() });
    players.forEach((p) => { p.match = this; });
    players.forEach((p, s) => p.send({ t: 'found', rematch, m: this.info(s) }));
    this.loadTimer = setTimeout(() => this.abort(this.ready.map((r) => !r)), LOAD_MS);
    players.forEach((p, s) => { if (!p.ws) this.drop(s); });
  }
  info(s) { const o = this.players[1 - s]; return { id: this.id, game: this.game, stake: this.stake, seat: s, foe: publicUser(o.user), me: publicUser(this.players[s].user) }; }
  faces() { return this.players.map((p) => ({ name: p.user.name, avatar: p.user.avatar })); }
  seat(p) { return this.players.indexOf(p); }
  all(m) { for (const p of this.players) p.send(m); }

  // ---- before the start: both sides must confirm the game is on screen ----
  setReady(s) { if (this.phase !== 'load' || this.ready[s]) return; this.ready[s] = true; if (this.ready[0] && this.ready[1]) { clearTimeout(this.loadTimer); this.phase = 'versus'; this.loadTimer = setTimeout(() => this.begin(), Math.max(200, VERSUS_MS - (Date.now() - this.foundAt))); } }
  abort(blame) { // whoever is still here goes back to the front of the queue
    if (this.phase === 'over') return; this.phase = 'over'; clearTimeout(this.loadTimer);
    this.players.forEach((p, s) => { p.match = null; if (blame[s]) { p.send({ t: 'aborted', requeued: false }); } else { p.send({ t: 'aborted', requeued: true }); this.hub.queue.add(p, p.wants, true); } });
  }
  begin() {
    this.phase = 'live'; this.startedAt = Date.now(); this.held = this.stake > 0; if (this.held) this.pay([-this.stake, -this.stake]); this.hub.post({ kind: 'start', at: Date.now(), game: this.game, stake: this.stake, p: this.faces() }); const seed = randomInt(2 ** 31), M = this;
    this.g = new ENGINES[this.game]({
      rng: rngFrom(seed), now: Date.now,
      to: (s, m, loose) => { const p = M.players[s]; if (!loose || (p.ws && p.ws.backlog < 32768)) p.send({ t: 'g', ...m }); },
      all: (m) => M.all({ t: 'g', ...m }),
      after: (ms, fn) => { const t = setTimeout(() => { M.timers.delete(t); if (M.phase === 'live') M.safe(fn); }, ms); M.timers.add(t); },
      clock: (s, sec, fn) => M.setClock(s, sec, fn),
      active: (s) => { M.strikes[s] = 0; },
      strike: (s) => { if (++M.strikes[s] < STRIKES) return false; M.finish(1 - s, 'Opponent stopped playing', null, s); return true; },
      end: (w, why, detail) => M.finish(w, why, detail),
    }, this.players.map((p) => p.user.power ?? 1));
    this.players.forEach((p, s) => p.send({ t: 'start', id: this.id, s: this.g.snapshot(s) })); this.safe(() => this.g.start());
  }
  pay(c) { const go = Promise.all(this.players.map((p, i) => this.hub.accounts.pay(p.user, c[i]))).catch((e) => console.error('[demo]', e)); return go; }
  safe(fn) { try { fn(); } catch (e) { console.error(`[${this.game}]`, e); this.cancel('Something broke on our side, so this match does not count.'); } }

  // ---- clocks. A turn clock pauses while its player is disconnected ----
  setClock(seat, sec, fn) {
    clearTimeout(this.timer); this.clock = null; if (sec === undefined) return this.all({ t: 'clock', seat: null, end: null });
    this.clock = { seat, left: sec * 1000, total: sec * 1000, fn }; this.runClock();
  }
  runClock() {
    const c = this.clock; if (!c) return; clearTimeout(this.timer);
    if (c.seat !== null && this.off[c.seat]) { c.end = null; return this.all({ t: 'clock', seat: c.seat, end: null, left: c.left, total: c.total }); }
    c.end = Date.now() + c.left; this.timer = setTimeout(() => { if (this.phase === 'live' && this.clock === c) { this.clock = null; this.safe(c.fn); } }, c.left + 250); // a little slack for the wire
    this.all({ t: 'clock', seat: c.seat, end: c.end, total: c.total });
  }

  // ---- connection loss ----
  drop(s) {
    if (this.phase === 'load' || this.phase === 'versus') return this.abort([0, 1].map((i) => i === s));
    if (this.phase === 'over') return this.leaveResult(s);
    if (this.off[s]) return; const at = Date.now();
    if (this.clock?.seat === s && this.clock.end) { this.clock.left = Math.max(3000, this.clock.end - at); }
    this.off[s] = { at, t: setTimeout(() => (this.off[1 - s] ? this.cancel('Both players lost connection.') : this.finish(1 - s, 'Opponent lost connection', null, s)), this.grace[s]) };
    this.players[1 - s].send({ t: 'foe', on: false, until: at + this.grace[s] }); if (this.clock?.seat === s) this.runClock();
  }
  back(s) {
    const o = this.off[s], p = this.players[s];
    if (o) { clearTimeout(o.t); this.grace[s] = Math.max(4000, this.grace[s] - (Date.now() - o.at)); this.off[s] = null; }
    p.send({ t: 'resume', m: this.info(s), phase: this.phase, s: this.g?.snapshot(s), foeOff: this.off[1 - s] ? this.off[1 - s].at + this.grace[1 - s] : null });
    if (this.phase === 'live') { this.players[1 - s].send({ t: 'foe', on: true }); if (this.clock) (this.clock.seat === s && !this.clock.end ? this.runClock() : p.send({ t: 'clock', seat: this.clock.seat, end: this.clock.end ?? null, left: this.clock.left, total: this.clock.total })); }
  }

  // ---- messages from a player ----
  input(s, m) { if (this.phase === 'live' && !this.off[s]) this.safe(() => this.g.input(s, m)); }
  react(s, i) { const now = Date.now(); if (now - this.reactAt[s] < 1200 || !Number.isInteger(i) || i < 0 || i > 5) return; this.reactAt[s] = now; this.players[1 - s].send({ t: 'react', i }); }
  quit(s) {
    if (this.phase === 'live') return this.finish(1 - s, 'Opponent left the match', null, s);
    if (this.phase === 'over') return this.leaveResult(s);
    this.hub.queue.dodge(this.players[s]); this.abort([0, 1].map((i) => i === s));
  }

  // ---- the end ----
  stop() { this.phase = 'over'; clearTimeout(this.timer); clearTimeout(this.loadTimer); this.timers.forEach(clearTimeout); this.timers.clear(); this.off.forEach((o) => o && clearTimeout(o.t)); }
  cancel(why) { if (this.phase === 'over') return; this.stop(); if (this.held) { this.held = false; this.pay([this.stake, this.stake]); } this.players.forEach((p) => { p.match = null; p.send({ t: 'void', why }); }); }
  async finish(winner, reason, detail = null, forfeit = null) {
    if (this.phase === 'over') return;
    const score = this.g.score(); this.stop(); const users = this.players.map((p) => p.user); let res;
    const show = users.every((u) => u.bot), won = [0, 1].map((s) => (winner === null ? 0 : winner === s ? this.stake : -this.stake)); if (this.held) { this.held = false; this.pay(won.map((w) => w + this.stake)); }
    this.settling = show ? Promise.resolve(users.map((u) => ({ practice: true, points: 0, xp: 0, mmr: [u.mmr, u.mmr], xpAt: [u.xp, u.xp], streak: 0, repeat: 1, unlocks: [] }))) : this.hub.ranking.settle({ id: this.id, game: this.game, users, score, winner, forfeit, reason, secs: Math.round((Date.now() - this.startedAt) / 1000) });
    try { res = await this.settling; } catch (e) { console.error('[settle]', e); this.players.forEach((p) => { p.match = null; p.send({ t: 'void', why: 'The result could not be saved, so this match does not count.' }); }); return; }
    const saves = await Promise.all(this.players.map(async (p) => { if (p.bot) return undefined; try { await this.hub.accounts.saves?.touch(p.user); return await this.hub.accounts.saves?.seal(p.user, p.token); } catch (e) { console.error('[saves]', e); } }));
    this.settled = true; this.hub.post({ kind: 'end', at: Date.now(), game: this.game, stake: this.stake, winner, p: this.faces() }); this.until = Date.now() + REMATCH_MS;
    this.players.forEach((p, s) => p.send({ t: 'over', winner, score, forfeit, reason: forfeit === s ? { 'Opponent stopped playing': 'You missed two turns in a row', 'Opponent lost connection': 'You lost connection' }[reason] ?? 'You left the match' : reason, detail, gain: res[s], stake: this.stake, demo: won[s], purse: p.user.demo, save: saves[s], me: publicUser(p.user), foe: publicUser(this.players[1 - s].user), until: this.until }));
    this.close = setTimeout(() => { for (const s of [0, 1]) this.leaveResult(s, true); }, REMATCH_MS);
    this.players.forEach((p, s) => { if (!p.ws || forfeit === s) this.leaveResult(s); });
  }
  leaveResult(s, late = false) { const p = this.players[s]; if (p.match !== this) return; p.match = null; const o = this.players[1 - s]; if (o.match === this) o.send({ t: 'rematch', gone: true, late }); if (this.players.every((q) => q.match !== this)) clearTimeout(this.close); }
  rematch(s) {
    if (this.phase !== 'over' || !this.settled || this.players.some((p) => p.match !== this)) return this.players[s].send({ t: 'rematch', gone: true });
    this.again[s] = true; this.players[1 - s].send({ t: 'rematch', want: true });
    if (this.again[0] && this.again[1]) { clearTimeout(this.close); new Match(this.hub, this.players, this.game, true); }
  }
}
