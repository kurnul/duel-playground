import { readFileSync, readdirSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { wordPoints } from '../../shared/geometry.js';
const DATA = new URL('../../data/', import.meta.url), LIST = brotliDecompressSync(Buffer.concat(readdirSync(DATA).filter((f) => f.startsWith('words.br.')).sort().map((f) => readFileSync(new URL(f, DATA))))).toString().split('\n').filter(Boolean);
const DICT = new Set(LIST);
const trie = {}; for (const w of LIST) { let n = trie; for (const ch of w) n = n[ch] ??= {}; n.$ = 1; }
const DICE = ['aaeegn', 'abbjoo', 'achops', 'affkps', 'aoottw', 'cimotu', 'deilrx', 'delrvy', 'distty', 'eeghnw', 'eeinsu', 'ehrtvw', 'eiosst', 'elrtty', 'himnuq', 'hlnnrz'];
export const NEAR = Array.from({ length: 16 }, (_, i) => { const o = []; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const x = i % 4 + dx, y = (i >> 2) + dy; if ((dx || dy) && x >= 0 && y >= 0 && x < 4 && y < 4) o.push(y * 4 + x); } return o; });
export function solve(board) {
  const found = new Set(), used = Array(16).fill(false);
  const go = (i, n, w) => { n = n[board[i]]; if (!n) return; w += board[i]; if (n.$) found.add(w); used[i] = true; for (const j of NEAR[i]) if (!used[j]) go(j, n, w); used[i] = false; };
  for (let i = 0; i < 16; i++) go(i, trie, '');
  return found;
}
export function makeBoard(rng) {
  for (;;) {
    const d = [...DICE]; for (let i = 15; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    const b = d.map((f) => f[Math.floor(rng() * 6)]), all = solve(b);
    if (all.size >= 90 && all.size <= 420) return { board: b, all };
  }
}
export class Words {
  constructor(ctx) { this.c = ctx; Object.assign(this, makeBoard(ctx.rng)); this.found = [new Map(), new Map()]; this.pts = [0, 0]; this.last = [0, 0]; }
  start() { this.go = this.c.now() + 3000; this.c.all({ e: 'go', go: this.go }); this.c.clock(null, 83, () => this.close()); this.live = true; }
  score() { return [...this.pts]; }
  snapshot(seat) { return { board: this.go && this.c.now() >= this.go - 400 ? this.board : null, go: this.go, pts: this.pts, mine: [...this.found[seat]], count: this.found.map((f) => f.size) }; }
  input(seat, m) {
    const now = this.c.now();
    if (m.k === 'board' && this.go && now >= this.go - 400) return this.c.to(seat, { e: 'board', board: this.board }); // nobody sees the letters early
    if (m.k !== 'word' || !this.live || now < this.go || !Array.isArray(m.path) || m.path.length < 3 || m.path.length > 16) return;
    const p = m.path;
    if (new Set(p).size !== p.length || p.some((i) => !Number.isInteger(i) || i < 0 || i > 15) || p.some((i, k) => k && !NEAR[p[k - 1]].includes(i))) return;
    if (now - this.last[seat] < 120 + p.length * 25) return; // faster than any hand can drag
    this.last[seat] = now; this.c.active(seat);
    const w = p.map((i) => this.board[i]).join(''), mine = this.found[seat];
    if (mine.has(w)) return this.c.to(seat, { e: 'word', w, r: 'again' });
    if (!DICT.has(w)) return this.c.to(seat, { e: 'word', w, r: 'no' });
    const n = wordPoints(w.length); mine.set(w, n); this.pts[seat] += n;
    this.c.to(seat, { e: 'word', w, r: 'ok', n });
    this.c.all({ e: 'pts', by: seat, pts: this.pts, count: this.found.map((f) => f.size), len: w.length });
  }
  close() {
    this.live = false; const [a, b] = this.pts, missed = [...this.all].filter((w) => !this.found[0].has(w) && !this.found[1].has(w)).sort((x, y) => y.length - x.length).slice(0, 6);
    this.c.end(a === b ? null : a > b ? 0 : 1, a === b ? 'Same score' : 'Most points', { words: this.found.map((f) => [...f].sort((x, y) => y[1] - x[1]).slice(0, 8)), missed, count: this.found.map((f) => f.size) });
  }
}
