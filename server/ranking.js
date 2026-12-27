// Ratings, points and records. Everything is written in one transaction per match.
import { SETS, unlocked, levelOf, rankOf, seasonId, START_MMR } from '../shared/catalog.js';
const DAY = 864e5;
export class Ranking {
  constructor(db) { this.db = db; }
  async gameMmr(id, game) { const [r] = await this.db.all('select mmr from game_stats where user_id = ? and game = ?', [id, game]); return r?.mmr ?? START_MMR; }
  // Playing the same person over and over pays out less and less, so two accounts cannot farm each other.
  async repeatFactor(a, b) { const [r] = await this.db.all('select count(*) n from matches where at > ? and ((a = ? and b = ?) or (a = ? and b = ?))', [Date.now() - DAY, a, b, b, a]); return r.n < 5 ? 1 : r.n < 10 ? 0.5 : 0; }
  async settle({ id, game, users, score, winner, forfeit, reason, secs }) {
    const now = Date.now(), season = seasonId(now), vsBot = users.some((u) => u.bot), f = vsBot ? 1 : await this.repeatFactor(users[0].id, users[1].id);
    const gm = await Promise.all(users.map((u, s) => (u.bot ? this.gameMmr(users[1 - s].id, game) : this.gameMmr(u.id, game)))), was = users.map((u) => u.mmr);
    const margin = forfeit != null ? 0.5 : Math.abs(score[0] - score[1]) / Math.max(1, score[0], score[1]);
    const real = (s) => (winner === null ? 0.5 : winner === s ? 1 : 0), exp = (r, s) => 1 / (1 + 10 ** ((r[1 - s] - r[s]) / 400));
    const undo = users.map((u) => ({ ...u })), writes = [], out = users.map((u, s) => {
      const r = real(s), played = u.wins + u.losses + u.draws, k = (played < 10 ? 48 : 28) * f;
      const before = { mmr: u.mmr, xp: u.xp, open: this.openItems(u) };
      let d = Math.round(k * (r - exp(was, s))); if (f && r === 1) d = Math.max(1, d); if (f && r === 0) d = Math.min(-1, d);    // a win always goes up, a loss always goes down
      const gd = Math.round(36 * f * (r - exp(gm, s)));
      u.mmr = Math.max(100, u.mmr + d); u.peak_mmr = Math.max(u.peak_mmr, u.mmr);
      if (r === 1) { u.wins++; u.streak++; u.best_streak = Math.max(u.best_streak, u.streak); } else if (r === 0) { u.losses++; u.streak = 0; } else u.draws++;
      const pts = Math.round(f * (forfeit === s ? 0 : r === 1 ? 20 + 10 * margin + Math.min(10, 2 * (u.streak - 1)) : r === 0.5 ? 12 : 2 + 8 * (1 - margin)));
      const xp = Math.round(f * (forfeit === s ? 0 : r === 1 ? 60 + 20 * margin : r === 0.5 ? 45 : 30 + 10 * (1 - margin))); u.xp += xp; u.seen = now;
      const w = r === 1 ? 1 : 0, l = r === 0 ? 1 : 0, t = r === 0.5 ? 1 : 0;
      if (!u.bot) writes.push(['update users set xp=?, mmr=?, peak_mmr=?, wins=?, losses=?, draws=?, streak=?, best_streak=?, seen=? where id=?', [u.xp, u.mmr, u.peak_mmr, u.wins, u.losses, u.draws, u.streak, u.best_streak, now, u.id]],
        ['insert into game_stats (user_id, game, mmr, wins, losses, draws) values (?,?,?,?,?,?) on conflict (user_id, game) do update set mmr=excluded.mmr, wins=wins+excluded.wins, losses=losses+excluded.losses, draws=draws+excluded.draws', [u.id, game, Math.max(100, gm[s] + gd), w, l, t]],
        ['insert into season_stats (season, user_id, points, wins, losses) values (?,?,?,?,?) on conflict (season, user_id) do update set points=points+excluded.points, wins=wins+excluded.wins, losses=losses+excluded.losses', [season, u.id, pts, w, l]]);
      return { points: pts, xp, mmr: [before.mmr, u.mmr], xpAt: [before.xp, u.xp], level: [levelOf(before.xp).level, levelOf(u.xp).level], rank: [rankOf(before.mmr).label, rankOf(u.mmr).label], streak: u.streak, repeat: f, unlocks: this.openItems(u).filter((x) => !before.open.includes(x)) };
    });
    const bot = users.find((u) => u.bot), uid = (u) => (u.bot ? 0 : u.id);
    writes.push(['insert into matches (id, game, season, a, b, sa, sb, winner, reason, da, db, secs, at, bot_name, bot_avatar) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [id, game, season, uid(users[0]), uid(users[1]), score[0], score[1], winner ?? -1, reason, out[0].mmr[1] - out[0].mmr[0], out[1].mmr[1] - out[1].mmr[0], secs, now, bot?.name ?? null, bot?.avatar ?? null]]);
    try { await this.db.batch(writes); } catch (e) { users.forEach((u, i) => Object.assign(u, undo[i])); throw e; }
    return out;
  }
  openItems(u) { return Object.entries(SETS).flatMap(([slot, list]) => list.filter((x) => x.need && unlocked(x, u)).map((x) => `${slot}:${x.id}`)); }
  async board(which, me, games) {
    const season = seasonId(Date.now()), look = 'u.id, u.name, u.avatar, u.card, u.mmr, u.xp';
    let rows, mine = null;
    if (which === 'global') {
      rows = await this.db.all(`select ${look}, u.wins, u.losses, u.mmr value from users u where u.wins+u.losses+u.draws > 0 order by u.mmr desc, u.wins desc, u.id limit 50`);
      if (me && me.wins + me.losses + me.draws) { const [r] = await this.db.all('select count(*) n from users where mmr > ? and wins+losses+draws > 0', [me.mmr]); mine = { rank: r.n + 1, value: me.mmr }; }
    } else if (games.includes(which)) {
      rows = await this.db.all(`select ${look}, g.wins, g.losses, g.mmr value from game_stats g join users u on u.id = g.user_id where g.game = ? order by g.mmr desc, g.wins desc, u.id limit 50`, [which]);
      const [g] = me ? await this.db.all('select mmr from game_stats where user_id = ? and game = ?', [me.id, which]) : [];
      if (g) { const [r] = await this.db.all('select count(*) n from game_stats where game = ? and mmr > ?', [which, g.mmr]); mine = { rank: r.n + 1, value: g.mmr }; }
    } else {
      rows = await this.db.all(`select ${look}, s.wins, s.losses, s.points value from season_stats s join users u on u.id = s.user_id where s.season = ? order by s.points desc, s.wins desc, u.id limit 50`, [season]);
      const [g] = me ? await this.db.all('select points from season_stats where season = ? and user_id = ?', [season, me.id]) : [];
      if (g) { const [r] = await this.db.all('select count(*) n from season_stats where season = ? and points > ?', [season, g.points]); mine = { rank: r.n + 1, value: g.points }; }
    }
    return { season, rows, mine };
  }
  async profile(u) {
    const [games, matches, [s]] = await Promise.all([
      this.db.all('select game, mmr, wins, losses, draws from game_stats where user_id = ?', [u.id]),
      this.db.all('select m.*, coalesce(ua.name, m.bot_name) an, coalesce(ua.avatar, m.bot_avatar) aa, coalesce(ub.name, m.bot_name) bn, coalesce(ub.avatar, m.bot_avatar) ba from matches m left join users ua on ua.id = m.a left join users ub on ub.id = m.b where m.a = ? or m.b = ? order by m.at desc limit 20', [u.id, u.id]),
      this.db.all('select points, wins, losses from season_stats where season = ? and user_id = ?', [seasonId(Date.now()), u.id])]);
    return { games, season: { id: seasonId(Date.now()), points: s?.points ?? 0, wins: s?.wins ?? 0, losses: s?.losses ?? 0 },
      matches: matches.map((m) => { const i = m.a === u.id ? 0 : 1; return { game: m.game, foe: i ? m.an : m.bn, foeAvatar: i ? m.aa : m.ba, score: i ? [m.sb, m.sa] : [m.sa, m.sb], result: m.winner < 0 ? 'draw' : m.winner === i ? 'win' : 'loss', reason: m.reason, delta: i ? m.db : m.da, at: m.at, secs: m.secs }; }) };
  }
}
