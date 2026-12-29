import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { SETS, unlocked } from '../shared/catalog.js';
const derive = promisify(scrypt), hash = (t) => createHash('sha256').update(t).digest('hex');
const A = 'Quick Lucky Rowdy Sly Turbo Brisk Bold Sharp Rogue Loud Swift Wild Calm Neon Dizzy Salty Clutch Hasty Mellow Steady'.split(' ');
const B = 'Otter Falcon Badger Comet Pickle Gecko Moose Wasp Panda Lynx Heron Mango Bison Cobra Raven Turnip Yak Marlin Ferret Walnut'.split(' ');
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const guestName = (wide) => `${pick(A)}${pick(B)}${Math.floor(10 + Math.random() * (wide ? 9990 : 90))}`;
const BAD = /(fuck|shit|cunt|nigg|fag+[oi0]|rapist|raper?$|nazi|hitler|kike|porn|pedo|admin|moderator|official|duelplayground|duelpark|pawnch)/;
export class Refusal extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }

export function checkName(name) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(name)) throw new Refusal('Use 3 to 16 letters, numbers or underscores.');
  const plain = name.toLowerCase().replace(/[_]/g, '').replace(/1/g, 'i').replace(/3/g, 'e').replace(/0/g, 'o').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't');
  if (BAD.test(plain)) throw new Refusal('Pick a different name.');
  return name;
}
const TAKEN = 'That name is taken. Pick another one.';
const checkPass = (p) => { if (typeof p !== 'string' || p.length < 8 || p.length > 200) throw new Refusal('Use a password of at least 8 characters.'); return p; };
const seal = async (p) => { const s = randomBytes(16); return `${s.toString('hex')}:${(await derive(p, s, 32)).toString('hex')}`; };
const opens = async (p, sealed) => { const [s, h] = sealed.split(':'); return timingSafeEqual(await derive(p, Buffer.from(s, 'hex'), 32), Buffer.from(h, 'hex')); };

export class Accounts {
  constructor(db) { this.db = db; this.live = new Map(); this.saves = null; }        // one shared object per user while the server runs
  keep(row) { if (!row) return null; const have = this.live.get(row.id); if (have) return have; this.live.set(row.id, row); return row; }
  async byToken(token) {
    if (!token || token.length > 100) return null;
    const [r] = await this.db.all('select u.* from sessions s join users u on u.id = s.user_id where s.token = ?', [hash(token)]);
    return this.keep(r);
  }
  // everyone starts with a random pile of demo SOL
  async purse(u) { if (u.demo === undefined) { const start = 500 + Math.floor(Math.random() * 2000); await this.db.run('insert into demo (user_id, amount) values (?, ?) on conflict (user_id) do nothing', [u.id, start]); const [r] = await this.db.all('select amount from demo where user_id = ?', [u.id]); u.demo ??= r.amount; } return u.demo; }
  async pay(u, change) { if (u.bot) return; u.demo += change; await this.db.run('update demo set amount = amount + ?, won = won + ? where user_id = ?', [change, Math.max(0, change), u.id]); await this.saves?.touch(u); }
  async byName(name) { const [r] = await this.db.all('select * from users where name_key = ?', [String(name).toLowerCase()]); return this.keep(r); }
  async session(user) { const t = randomBytes(32).toString('base64url'); await this.db.run('insert into sessions (token, user_id, created) values (?, ?, ?)', [hash(t), user.id, Date.now()]); return t; }
  async guest() {
    for (let i = 0; i < 8; i++) {
      const name = guestName(i > 3), now = Date.now();
      const rows = await this.db.all(`insert into users (name, name_key, created, seen, avatar) values (?, ?, ?, ?, ?) on conflict (name_key) do nothing returning *`, [name, name.toLowerCase(), now, now, pick(['die', 'cat', 'pup', 'bolt', 'eight'])]);
      if (rows[0]) return this.keep(rows[0]);
    }
    throw new Refusal('Could not create a player. Try again.', 503);
  }
  async claim(user, name, pass) {
    if (!user.guest) throw new Refusal('This player already has a password.');
    checkName(name); const sealed = await seal(checkPass(pass)), other = await this.byName(name);
    if (other && other.id !== user.id) throw new Refusal(TAKEN);
    await this.db.run('update users set name = ?, name_key = ?, pass = ?, guest = 0 where id = ?', [name, name.toLowerCase(), sealed, user.id]);
    Object.assign(user, { name, name_key: name.toLowerCase(), pass: sealed, guest: 0 }); await this.saves?.touch(user);
  }
  // a new account in one step: a guest keeps their progress, anyone else gets a fresh player. Nothing is created if the name or password is refused
  async signup(user, name, pass) {
    if (user?.guest) { await this.claim(user, name, pass); return user; }
    checkName(name); checkPass(pass); if (await this.byName(name)) throw new Refusal(TAKEN);
    const u = await this.guest(); await this.claim(u, name, pass); return u;
  }
  async login(name, pass) {
    const u = typeof name === 'string' ? await this.byName(name.slice(0, 40)) : null;
    const good = await opens(String(pass ?? '').slice(0, 200), u?.pass ?? '00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000');
    if (!u?.pass || !good) throw new Refusal('Name and password do not match.', 401);
    return u;
  }
  async logout(token) { if (token) await this.db.run('delete from sessions where token = ?', [hash(token)]); }
  async equip(user, slot, id) {
    const item = Object.hasOwn(SETS, slot) && SETS[slot].find((x) => x.id === id);
    if (!item) throw new Refusal('No such item.'); if (!unlocked(item, user)) throw new Refusal('You have not unlocked that yet.', 403);
    await this.db.run(`update users set ${slot} = ? where id = ?`, [id, user.id]); user[slot] = id; await this.saves?.touch(user);
  }
}
export const publicUser = (u) => ({ id: u.id, name: u.name, guest: !!u.guest, xp: u.xp, mmr: u.mmr, peak_mmr: u.peak_mmr, wins: u.wins, losses: u.losses, draws: u.draws, streak: u.streak, best_streak: u.best_streak, avatar: u.avatar, card: u.card, trail: u.trail, created: u.created, bot: !!u.bot, power: u.power ?? 1 });
