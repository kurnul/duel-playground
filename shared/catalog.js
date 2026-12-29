// Everything both sides need to know about games, ranks, levels and cosmetics.
export const GAMES = {
  pool:   { name: '8-Ball Pool',   short: 'Pool',      mode: 'turns', blurb: 'Clear your set, then sink the 8.', how: 'Drag on the table to aim. Pull the cue slider down and let go to shoot.' },
  cups:   { name: 'Cup Pong',      short: 'Cup Pong',  mode: 'turns', blurb: 'Two throws a turn. Sink both to go again.', how: 'Flick the ball up at the cups. Longer flick, longer throw.' },
  darts:  { name: 'Darts',         short: 'Darts',     mode: 'turns', blurb: 'Race from 201 to exactly zero.', how: 'Hold to aim, wait for your hand to steady, let go to throw.' },
  golf:   { name: 'Mini Golf',     short: 'Mini Golf', mode: 'live',  blurb: 'Same three holes, same time. Fewest strokes.', how: 'Pull back anywhere on the green and let go to putt.' },
  hoops:  { name: 'Basketball',    short: 'Hoops',     mode: 'live',  blurb: '45 seconds. The hoop starts moving.', how: 'Flick the ball at the hoop. A clean swish scores 3, anything else 2.' },
  words:  { name: 'Word Hunt',     short: 'Word Hunt', mode: 'live',  blurb: 'One board, 80 seconds, longest words win.', how: 'Drag through touching letters to spell words of three letters or more.' },
  sea:    { name: 'Sea Battle',    short: 'Sea Battle',mode: 'turns', blurb: 'Hide your fleet. Hit and you fire again.', how: 'Drag ships to move them and tap to turn them. Then tap the enemy grid to fire.' },
  dots:   { name: 'Dots & Boxes',  short: 'Dots',      mode: 'turns', blurb: 'Close a box, claim it, move again.', how: 'Tap between two dots to draw a line. Finish a box to claim it.' },
  // the main event. Added last because saved progress stores games by their place in this list
  pets:   { name: 'Pet Battle',    short: 'Pet Battle',mode: 'live',  blurb: 'Mash, smash, dodge. Last pet standing wins.', how: 'Tap them to punch. Dodge when they wind up. Grab what drops. Keep moving, or you lose health.' },
};
export const GAME_IDS = Object.keys(GAMES), MINI = GAME_IDS.filter((g) => g !== 'pets');

// ---- rank -------------------------------------------------------------------
export const START_MMR = 1000;
const LADDER = [['Copper', 0, 950, 1000], ['Silver', 1050, 1100, 1150], ['Gold', 1200, 1250, 1300], ['Prism', 1350, 1400, 1450], ['Obsidian', 1500, 1565, 1630], ['Apex', 1700]];
export const TIERS = LADDER.flatMap(([name, ...mins], d) => mins.map((min, i) => ({ division: d, name, step: mins.length > 1 ? 3 - i : 0, min, label: mins.length > 1 ? `${name} ${['', 'I', 'II', 'III'][3 - i]}` : name })));
export function rankOf(mmr) {
  let i = TIERS.length - 1;
  while (i > 0 && mmr < TIERS[i].min) i--;
  const t = TIERS[i], next = TIERS[i + 1];
  const from = i === 0 ? 900 : t.min;
  return { ...t, index: i, next: next?.label ?? null, nextAt: next?.min ?? null, progress: next ? Math.max(0, Math.min(1, (mmr - from) / (next.min - from))) : 1 };
}

// ---- levels -----------------------------------------------------------------
export const xpForLevel = (n) => 100 + (n - 1) * 35;           // xp needed to go from level n to n+1
export function levelOf(xp) {
  let n = 1, left = xp;
  while (left >= xpForLevel(n)) left -= xpForLevel(n++);
  return { level: n, into: left, need: xpForLevel(n) };
}

// ---- seasons: one per calendar month (UTC) ------------------------------------
export const seasonId = (ms) => new Date(ms).toISOString().slice(0, 7);
export const seasonEnds = (ms) => { const d = new Date(ms); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };

// ---- cosmetics ----------------------------------------------------------------
// need: {level} | {wins} | {streak} | {mmr}. Nothing is for sale.
// The pets. Ids are older than the names, because saved players still use them.
export const AVATARS = [
  { id: 'die', name: 'Mochi' }, { id: 'cat', name: 'Tango' }, { id: 'pup', name: 'Biscuit' }, { id: 'bolt', name: 'Zip' }, { id: 'eight', name: 'Octo' },
  { id: 'cup', name: 'Bubs', need: { level: 2 } }, { id: 'stick', name: 'Ribbit', need: { level: 3 } }, { id: 'flame', name: 'Ember', need: { streak: 3 } },
  { id: 'planet', name: 'Axel', need: { level: 5 } }, { id: 'eye', name: 'Hoot', need: { wins: 10 } }, { id: 'robot', name: 'Peanut', need: { level: 8 } },
  { id: 'skull', name: 'Bao', need: { streak: 5 } }, { id: 'rocket', name: 'Drago', need: { level: 12 } }, { id: 'shark', name: 'Chomp', need: { wins: 50 } },
  { id: 'gem', name: 'Prism', need: { mmr: 1350 } }, { id: 'crown', name: 'Rory', need: { streak: 10 } }, { id: 'peak', name: 'Nova', need: { mmr: 1700 } },
];
export const CARDS = [
  { id: 'court', name: 'Court' }, { id: 'stripe', name: 'Stripes', need: { level: 2 } }, { id: 'check', name: 'Checkers', need: { level: 4 } },
  { id: 'dots', name: 'Dots', need: { wins: 5 } }, { id: 'zig', name: 'Zigzag', need: { level: 7 } }, { id: 'rings', name: 'Rings', need: { streak: 4 } },
  { id: 'bricks', name: 'Bricks', need: { level: 10 } }, { id: 'rays', name: 'Rays', need: { mmr: 1200 } }, { id: 'scales', name: 'Scales', need: { wins: 100 } },
];
export const TRAILS = [
  { id: 'none', name: 'No trail' }, { id: 'ribbon', name: 'Ribbon', need: { level: 3 } }, { id: 'beads', name: 'Beads', need: { level: 6 } },
  { id: 'sparks', name: 'Sparks', need: { streak: 5 } }, { id: 'blocks', name: 'Blocks', need: { level: 9 } }, { id: 'comet', name: 'Comet', need: { wins: 25 } },
];
export const SETS = { avatar: AVATARS, card: CARDS, trail: TRAILS };
export function unlocked(item, u) {
  const n = item.need;
  if (!n) return true;
  if (n.level) return levelOf(u.xp).level >= n.level;
  if (n.wins) return u.wins >= n.wins;
  if (n.streak) return u.best_streak >= n.streak;
  if (n.mmr) return u.peak_mmr >= n.mmr;
  return false;
}
export function needText(item) {
  const n = item.need;
  if (!n) return 'Yours from the start';
  if (n.level) return `Reach level ${n.level}`;
  if (n.wins) return `Win ${n.wins} matches`;
  if (n.streak) return `Win ${n.streak} in a row`;
  return `Reach ${rankOf(n.mmr).label}`;
}

// demo SOL, counted in hundredths. It is play money.
export const STAKES = [0, 10, 50, 100, 500], BOT_WAIT = 10;
export const demo = (n) => (n / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const REACTIONS = ['Nice shot', 'Close one', 'Good game', 'Whoa', 'Oops', 'Bring it'];
