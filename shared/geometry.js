// Dimensions and motion that the server simulates with and the client draws with.

// ---- pool: 224 x 112 bed, origin at a corner, long side is x -------------------
export const POOL = { W: 224, H: 112, R: 3.45, HEAD: 56, FOOT: 160, MAX: 700 };
const cg = 7.6, sg = 7.2, W = POOL.W, H = POOL.H, M = W / 2, d = 5;
export const POCKETS = [
  { x: -1.6, y: -1.6, r: 7.4 }, { x: M, y: -3.6, r: 7 }, { x: W + 1.6, y: -1.6, r: 7.4 },
  { x: -1.6, y: H + 1.6, r: 7.4 }, { x: M, y: H + 3.6, r: 7 }, { x: W + 1.6, y: H + 1.6, r: 7.4 },
];
// each cushion is a polyline: jaw, nose, jaw
export const CUSHIONS = [
  [[cg - d, -d], [cg, 0], [M - sg, 0], [M - sg + 2, -d]], [[M + sg - 2, -d], [M + sg, 0], [W - cg, 0], [W - cg + d, -d]],
  [[cg - d, H + d], [cg, H], [M - sg, H], [M - sg + 2, H + d]], [[M + sg - 2, H + d], [M + sg, H], [W - cg, H], [W - cg + d, H + d]],
  [[-d, cg - d], [0, cg], [0, H - cg], [-d, H - cg + d]], [[W + d, cg - d], [W, cg], [W, H - cg], [W + d, H - cg + d]],
];

// ---- cup pong: metres. x across, y up, z away from the thrower ------------------
export const CUPS = { HALF: 0.46, Z0: 0.15, Z1: 2.5, TOP: 0.17, R: 0.083, BASE: 0.058, BALL: 0.028, START: [0, 0.3, 0] };
const row = (z, n) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 0.172, z]);
export const RACKS = {
  6: [...row(1.9, 1), ...row(2.05, 2), ...row(2.2, 3)],
  3: [...row(1.97, 1), ...row(2.12, 2)],
  1: [[0, 2.05]],
};

// ---- basketball: metres -----------------------------------------------------------
export const HOOP = { Y: 2.55, Z: 3.1, R: 0.265, BALL: 0.125, BOARD_Z: 3.42, BOARD_W: 0.62, BOARD_Y0: 2.45, BOARD_Y1: 3.35, START: [0, 0.75, 0], SECONDS: 45, COOLDOWN: 650 };
export function hoopX(sec) {           // seconds since tip-off
  if (sec < 14) return 0;
  const a = Math.min(1, (sec - 14) / 3);
  if (sec < 30) return a * 0.55 * Math.sin((sec - 14) * 1.25);
  return 0.55 * Math.sin(16 * 1.25 + (sec - 30) * 2.1);
}

// ---- darts: millimetres from the bull, y up ------------------------------------------
export const BOARD = { ORDER: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], BULL: 8, OUTER: 19, T0: 95, T1: 109, D0: 158, D1: 172 };
export function dartScore(x, y) {
  const r = Math.hypot(x, y);
  if (r <= BOARD.BULL) return { points: 50, label: 'Bullseye' };
  if (r <= BOARD.OUTER) return { points: 25, label: 'Outer bull' };
  if (r > BOARD.D1) return { points: 0, label: 'Off the board' };
  const a = (Math.atan2(x, y) * 180 / Math.PI + 360 + 9) % 360;
  const n = BOARD.ORDER[Math.floor(a / 18) % 20];
  if (r >= BOARD.T0 && r <= BOARD.T1) return { points: n * 3, label: `Triple ${n}` };
  if (r >= BOARD.D0) return { points: n * 2, label: `Double ${n}` };
  return { points: n, label: `${n}` };
}
// How far the hand has drifted from the aim point after holding for `ms`. Seeded per dart by the server.
export function sway(seed, ms) {
  const t = ms / 1000, f = (k) => ((Math.sin(seed * k) * 43758.5453) % 1 + 1) % 1 * Math.PI * 2;
  const steady = Math.min(1, t / 1.0), tired = Math.max(0, t - 2.6);
  const amp = 46 * (1 - steady) ** 1.6 + 15 + Math.min(45, tired * 16);
  return [amp * (0.72 * Math.sin(t * 4.3 + f(1.7)) + 0.28 * Math.sin(t * 9.1 + f(2.9))), amp * (0.72 * Math.sin(t * 5.2 + f(4.1)) + 0.28 * Math.sin(t * 7.7 + f(5.3)))];
}

// ---- sea battle -------------------------------------------------------------------------
export const SEA = { N: 8, FLEET: [4, 3, 3, 2, 2] };
export const shipCells = (s) => Array.from({ length: s.len }, (_, i) => (s.y + (s.v ? i : 0)) * SEA.N + s.x + (s.v ? 0 : i));
export function fleetOk(ships) {
  if (!Array.isArray(ships) || ships.length !== SEA.FLEET.length) return false;
  const seen = new Set();
  for (let k = 0; k < ships.length; k++) {
    const s = ships[k];
    if (!s || !Number.isInteger(s.x) || !Number.isInteger(s.y) || s.x < 0 || s.y < 0) return false;
    if (s.x + (s.v ? 1 : SEA.FLEET[k]) > SEA.N || s.y + (s.v ? SEA.FLEET[k] : 1) > SEA.N) return false;
    for (const c of shipCells({ x: s.x, y: s.y, v: !!s.v, len: SEA.FLEET[k] })) { if (seen.has(c)) return false; seen.add(c); }
  }
  return true;
}
export function randomFleet(rand = Math.random) {
  for (;;) {
    const ships = SEA.FLEET.map((len) => { const v = rand() < 0.5; return { len, v, x: Math.floor(rand() * (v ? SEA.N : SEA.N - len + 1)), y: Math.floor(rand() * (v ? SEA.N - len + 1 : SEA.N)) }; });
    if (fleetOk(ships)) return ships;
  }
}

// ---- dots & boxes: 5x5 boxes. Lines 0..29 are horizontal, 30..59 vertical -------------------
export const DOTS = { N: 5, H: 30, LINES: 60 };
export const boxLines = (r, c) => [r * 5 + c, (r + 1) * 5 + c, 30 + r * 6 + c, 30 + r * 6 + c + 1];

export const wordPoints = (n) => (n < 3 ? 0 : [100, 400, 800, 1400, 1800, 2200][n - 3] ?? 2200 + (n - 8) * 400);
