import { C, text, disc, clamp } from '../stage.js';
import { wordPoints } from '/shared/geometry.js';
import { drawCoin } from '../sol.js';
export function mount(st, api) {
  let board = null, go = 0, path = [], held = false, found = [], last = null, L, cnt = 9, asked = false, counts = [0, 0];
  function layout() { const g = Math.min(st.w - 28, st.h - 200, 520); L = { g, t: g / 4, x: (st.w - g) / 2, y: 104 + Math.max(0, (st.h - 200 - g) / 2) }; } st.resized = layout; layout();
  const cell = (p, loose) => { const x = (p.x - L.x) / L.t, y = (p.y - L.y) / L.t, i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i > 3 || j > 3) return -1; return loose || Math.hypot(x - i - 0.5, y - j - 0.5) < 0.42 ? j * 4 + i : -1; };
  const near = (a, b) => Math.abs((a % 4) - (b % 4)) < 2 && Math.abs((a >> 2) - (b >> 2)) < 2;
  const live = () => board && api.now() >= go;
  function add(i) { if (i < 0) return; const n = path.length; if (n > 1 && path[n - 2] === i) { path.pop(); return api.sfx('tick'); } if (path.includes(i) || (n && !near(path[n - 1], i))) return; path.push(i); api.sfx('tick'); }
  st.ptr = { down(p) { if (!live()) return; held = true; last = null; path = []; add(cell(p, true)); }, move(p) { if (held) add(cell(p)); }, up() { if (!held) return; held = false; if (path.length > 2) { api.send('word', { path: [...path] }); } else path = []; }, cancel() { held = false; path = []; } };
  st.draw = (c, w) => {
    const now = api.now(), { t, x, y, g } = L, left = Math.ceil((go - now) / 1000);
    if (go && left > 0) { if (left !== cnt) { cnt = left; api.sfx('tick'); } } else if (go && cnt && cnt < 9) { cnt = 0; api.sfx('go'); } if (go && !board && !asked && left <= 0) { asked = true; api.send('board'); }
    c.strokeStyle = C.chalk; c.lineWidth = 4; const col = last ? (last.r === 'ok' ? '#a98bff' : '#cdd6e6') : C.me;
    for (let i = 0; i < 16; i++) { const a = x + (i % 4) * t + 3, b = y + (i >> 2) * t + 3, on = path.includes(i); const hop = on && last?.r === 'ok' ? -6 * Math.abs(Math.sin(now / 90 + path.indexOf(i))) : 0; c.fillStyle = on ? col : (i + (i >> 2)) % 2 ? '#ffd9e8' : '#d8eeff'; c.beginPath(); c.roundRect(a, b + hop, t - 6, t - 6, t * 0.18); c.fill(); if (!board) drawCoin(c, a + t / 2 - 3, b + t / 2 - 3, t * 0.27, { turn: Math.cos(now / 380 + i * 0.5) }); if (board) text(c, board[i].toUpperCase(), a + t / 2 - 3, b + t / 2 + hop, t * 0.52, C.ink); }
    if (!board && go) text(c, Math.max(1, left), w / 2, y + g / 2, 150, C.violet);
    if (path.length > 1) { c.strokeStyle = 'rgb(34 48 92 / .22)'; c.lineWidth = t * 0.14; c.lineCap = c.lineJoin = 'round'; c.beginPath(); path.forEach((i, n) => { const a = x + (i % 4 + 0.5) * t, b = y + ((i >> 2) + 0.5) * t; n ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); }
    const word = path.map((i) => board[i]).join('').toUpperCase(); if (word) { const s = last ? (last.r === 'ok' ? `${word} +${last.n}` : last.r === 'again' ? `${word} already found` : `${word} is not in the list`) : word; const size = Math.min(34, (w - 24) / (s.length * 0.72)); text(c, s, w / 2, y - 26, size, last ? (last.r === 'ok' ? C.lime : C.dim) : C.chalk); }
    const by = y + g + 26; let bx = L.x; c.textAlign = 'left'; for (const [q, n] of [...found].reverse()) { c.font = '700 16px "DM Sans"'; const ww = c.measureText(q.toUpperCase()).width + 16; if (bx + ww > x + g) break; text(c, q.toUpperCase(), bx, by, 16, n >= 800 ? C.lime : C.chalk, { font: '"DM Sans"', align: 'left', weight: 700 }); bx += ww; }
  };
  const tally = (pts) => { api.score(pts); for (const q of [0, 1]) api.sub(q, `${counts[q]} words`); };
  return {
    sync(n) { api.turn('both'); go = n.go ?? 0; board = n.board; found = n.mine; counts = n.count; tally(n.pts); api.say(board ? '' : 'Drag through letters that touch', true); },
    on(m) { if (m.e === 'go') go = m.go; if (m.e === 'board') { board = m.board; api.say(''); } if (m.e === 'word') { last = m; api.sfx(m.r === 'ok' ? (m.n >= 800 ? 'big' : 'good') : 'bad'); if (m.r === 'ok') found.push([m.w, m.n]); const p = path; setTimeout(() => { if (path === p && !held) { path = []; last = null; } }, 650); } if (m.e === 'pts') { counts = m.count; tally(m.pts); } }, end() {},
  };
}
