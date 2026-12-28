// Pet tiles, card patterns, trails and game posters. All drawn here as vectors.
export const INK = '#2a1259', LIME = '#7fdcff', VIO = '#ff9fd0', CHALK = '#ffffff';
import { pet, petBody } from './pets.js';
// a pet's face on a coloured tile: used wherever a player is shown small
export const avatar = (id, bg = CHALK, cls = '') => `<svg class="av ${cls}" viewBox="0 0 200 200" aria-hidden="true"><path d="M0 0h200v200H0z" fill="${bg}"/><g transform="translate(14 22) scale(.86)">${petBody(id, { arms: false })}</g></svg>`;

const P = {
  court: [160, '<path d="M0 80h160M80 0v160" stroke-width="5"/><circle cx="80" cy="80" r="42" stroke-width="5"/>'],
  stripe: [60, '<path d="M-10 70 70-10M-40 40 40-40M20 100 100 20" stroke-width="16"/>'],
  check: [72, '<path d="M0 0h36v36H0zM36 36h36v36H36z" fill="#fff" stroke="none"/>'],
  dots: [48, '<circle cx="12" cy="12" r="8" fill="#fff" stroke="none"/><circle cx="36" cy="36" r="8" fill="#fff" stroke="none"/>'],
  zig: [64, '<path d="M-4 20 16 4l16 16L48 4l20 16M-4 52l20-16 16 16 16-16 20 16" stroke-width="9"/>'],
  rings: [90, '<circle cx="45" cy="45" r="38" stroke-width="7"/><circle cx="45" cy="45" r="22" stroke-width="7"/><circle cx="45" cy="45" r="6" stroke-width="7"/>'],
  bricks: [80, '<path d="M0 2h80M0 42h80M20 2v40M60 42v40" stroke-width="6"/>'],
  rays: [200, '<path d="M100 100 0 0h40zM100 100 80 0h40zM100 100 160 0h40zM100 100l100-60v40zM100 100l100 20v40zM100 100l100 100h-40zM100 100l20 100H80zM100 100 40 200H0zM100 100 0 160v-40zM100 100 0 80V40z" fill="#fff" stroke="none"/>'],
  scales: [60, '<path d="M0 0a30 30 0 0 0 60 0M-30 30a30 30 0 0 0 60 0M30 30a30 30 0 0 0 60 0" stroke-width="6"/>'],
};
export const cardCss = (id) => { const [n, d] = P[id] ?? P.court; return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}"><g fill="none" stroke="#fff" opacity=".45">${d}</g></svg>`)}")`; };

// trail: pts is [[x,y],...] oldest first
export function drawTrail(c, id, pts, color, r) {
  const n = pts.length; if (n < 2) return; c.save(); c.fillStyle = c.strokeStyle = color; c.lineCap = 'round';
  if (id === 'none') { c.globalAlpha = 0.22; c.lineWidth = r * 0.7; line(c, pts); }
  else if (id === 'ribbon') for (let i = 1; i < n; i++) { c.globalAlpha = 0.75 * i / n; c.lineWidth = r * 1.5 * i / n; line(c, [pts[i - 1], pts[i]]); }
  else if (id === 'beads') for (let i = n - 1; i >= 0; i -= 3) { c.globalAlpha = 0.85 * i / n; c.beginPath(); c.arc(...pts[i], r * 0.45 * (0.4 + i / n), 0, 7); c.fill(); }
  else if (id === 'sparks') for (let i = n - 1; i >= 0; i -= 2) { const k = i / n, a = i * 2.4, d = r * (1.3 - k); c.globalAlpha = k * 0.9; const x = pts[i][0] + Math.cos(a) * d, y = pts[i][1] + Math.sin(a) * d, s = r * 0.42 * k + 1; c.beginPath(); c.moveTo(x, y - s * 2); c.lineTo(x + s * .6, y); c.lineTo(x, y + s * 2); c.lineTo(x - s * .6, y); c.fill(); }
  else if (id === 'blocks') for (let i = n - 1; i >= 0; i -= 3) { const s = r * 1.1 * (0.3 + 0.7 * i / n); c.globalAlpha = 0.8 * i / n; c.fillRect(pts[i][0] - s / 2, pts[i][1] - s / 2, s, s); }
  else if (id === 'comet') { for (let i = 1; i < n; i++) { const k = i / n; c.globalAlpha = 0.5 * k; c.lineWidth = r * 2 * k; line(c, [pts[i - 1], pts[i]]); c.globalAlpha = 0.9 * k; c.lineWidth = r * 0.7 * k; c.strokeStyle = CHALK; line(c, [pts[i - 1], pts[i]]); c.strokeStyle = color; } }
  c.restore();
}
const line = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };

// ---- posters, 200 x 150. `.mv` parts keep moving -------------------------
import { coin } from './sol.js';
const at = (x, y, r, cls = '') => `<g class="${cls}"><svg x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}" viewBox="0 0 48 48">${coin().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>`;
const A = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), W = '#fff', B = '#6fc0ff', P2 = '#ff8fc3', Y = '#ffd93b';
const ball = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="${W}"/>`;
export const POSTER = {
  pets: `<path fill="#7b3ff2" d="M0 0h200v150H0z"/><ellipse cx="100" cy="150" rx="120" ry="46" fill="#5a22c8"/><svg x="4" y="30" width="100" height="100" viewBox="-12 -20 224 220">${petBody('die', { gloves: true, mood: 'mad' })}</svg><svg x="98" y="30" width="100" height="100" viewBox="-12 -20 224 220">${petBody('stick', { gloves: true })}</svg>`,
  pool: `<path fill="#cfe9ff" d="M0 0h200v150H0z"/><path d="M0 0h200v14H0z" fill="#ffb3d6"/><circle cx="194" cy="10" r="18" fill="${INK}"/>${at(46, 48, 21, 'mv m-spin')}<g class="mv m-pool"><circle cx="80" cy="97" r="15" fill="${W}"/></g>${ball(118, 66, 15, Y)}${ball(139, 43, 15, P2)}${ball(149, 73, 15, '#ff7a5c')}${ball(170, 50, 15, INK)}<g class="mv m-cue"><path d="M-6 163 66 107l5 6-70 57z" fill="#e3a766"/><path d="M60 111.500l6-4.500 5 6-6 4.700z" fill="${INK}"/></g>`,
  cups: `<path fill="#ffe3ef" d="M0 0h200v150H0z"/><path d="M52 58h96l44 92H8z" fill="${W}"/><path d="M100 58v92" stroke="#ffc2dc" stroke-width="3"/>${[[64, 34], [100, 34], [136, 34], [82, 52], [118, 52], [100, 72]].map(([x, y]) => `<path d="M${x - 16} ${y}h32l-5 36h-22z" fill="${B}"/><ellipse cx="${x}" cy="${y}" rx="16" ry="5.500" fill="#2f87d8" stroke="${W}" stroke-width="2.500"/>${at(x, y + 20, 7.5)}`).join('')}<g class="mv m-arc"><circle cx="146" cy="118" r="11" fill="${Y}"/></g>`,
  darts: `<path fill="#e8ddff" d="M0 0h200v150H0z"/><g transform="translate(112 82)"><circle r="98" fill="${W}"/>${A(20, (i) => `<path transform="rotate(${i * 18})" d="M0 0-13.300-84a85 85 0 0 1 26.600 0z" fill="${i % 2 ? '#fff' : '#d8eeff'}"/><path transform="rotate(${i * 18})" d="M-13.300-84a85 85 0 0 1 26.600 0l-1.300 8a77 77 0 0 0-24 0zM-8.200-52a53 53 0 0 1 16.400 0l1.200-7a60 60 0 0 0-18.800 0z" fill="${i % 2 ? B : P2}"/>`)}</g>${at(112, 82, 15, 'mv m-spin')}<g class="mv m-dart"><path d="M112 82 72 104l3 5z" fill="${INK}"/><path d="M76 98 40 116l7 11 34-22z" fill="${INK}"/><path d="M45 110 14 116l12 6-4 15 28-15z" fill="${Y}"/></g>`,
  golf: `<path fill="#fff3c4" d="M0 0h200v150H0z"/><path d="M14 160V26h172v66H92v68z" fill="#bff0d0" stroke="#ffa6cf" stroke-width="7"/><path d="M104 34h30v50h-30z" fill="#ffe08a"/><ellipse cx="160" cy="62" rx="12" ry="9" fill="${INK}"/><path d="M160 62V8" stroke="${INK}" stroke-width="3.500"/><g class="mv m-flag"><path d="M160 6h-32l8 12-8 12h32z" fill="${B}"/>${at(148, 18, 8)}</g><path d="M52 122C52 70 60 60 96 60" fill="none" stroke="${W}" stroke-dasharray="2 7" stroke-width="4" stroke-linecap="round"/><g class="mv m-putt"><circle cx="52" cy="124" r="9" fill="${W}" stroke="${B}" stroke-width="3"/></g>`,
  hoops: `<path fill="#d5f6e3" d="M0 0h200v150H0z"/><g class="mv m-slide"><path d="M46 6h108v70H46z" fill="${W}" stroke="${B}" stroke-width="5"/><path d="M56 40l14-9 12 7 14-17 14 9 12-12 20 5" fill="none" stroke="#1c7fd6" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${at(142, 24, 8)}<path d="M80 46h40v24H80z" fill="none" stroke="${P2}" stroke-width="4"/><path d="M68 76l9 44 11-9 12 11 12-11 11 9 9-44M77 120 90 78M123 120l-13-42M88 111 74 80M112 111l14-31" fill="none" stroke="${INK}" stroke-width="2.500" opacity=".5"/><ellipse cx="100" cy="76" rx="33" ry="8" fill="none" stroke="#ff8a3d" stroke-width="6"/></g><g class="mv m-hoop"><circle cx="158" cy="116" r="24" fill="#ff9d4d"/><path d="M134 116h48M158 92v48M141 99c12 10 12 24 0 34M175 99c-12 10-12 24 0 34" fill="none" stroke="${INK}" stroke-width="3"/></g>`,
  words: `<path fill="#dff0ff" d="M0 0h200v150H0z"/>${['M', 'I', 'N', 'T', 'E', 'S', 'O', 'L', 'P', 'L', 'A', 'Y'].map((l, i) => { const x = 14 + (i % 4) * 44, y = 10 + (i >> 2) * 44, on = [5, 6, 7].includes(i); return `<g class="mv m-tile" style="animation-delay:${(i % 4) * 0.12 + (i >> 2) * 0.2}s"><rect x="${x}" y="${y}" width="40" height="40" rx="9" fill="${on ? '#8a5cf0' : (i + (i >> 2)) % 2 ? '#ffc2dc' : W}"/><text x="${x + 20}" y="${y + 29}" text-anchor="middle" font-family="Archivo Black" font-size="24" fill="${on ? W : INK}">${l}</text></g>`; }).join('')}`,
  sea: `<path fill="#bfe3ff" d="M0 0h200v150H0z"/><path d="M0 30h200M0 60h200M0 90h200M0 120h200M40 0v150M80 0v150M120 0v150M160 0v150" stroke="#fff" stroke-width="2.500"/><g class="mv m-boat"><path d="M46 36h98q15 0 15 9t-15 9H46z" fill="#ff8fc3"/>${at(104, 45, 8)}</g><g class="mv m-boat" style="animation-delay:-1.300s"><path d="M80 96h76q-3 20-12 20H92q-9 0-12-20z" fill="${W}"/><path d="M116 96V70l22 13z" fill="${Y}"/>${at(118, 106, 7)}</g><g class="mv m-hit"><path d="M60 24l5 12 12-6-5 12 13 4-13 5 6 12-13-6-5 13-5-13-12 6 6-12-13-5 13-4-6-12 12 6z" fill="${Y}"/><circle cx="60" cy="46" r="5" fill="${INK}"/></g>`,
  dots: `<path fill="#fff" d="M0 0h200v150H0z"/><path d="M28 21h48v54H28zM76 75h48v54H76z" fill="#8fd0ff"/><path d="M124 21h48v54h-48z" fill="#ffa6cf"/>${at(52, 48, 14, 'mv m-spin')}${at(100, 102, 14, 'mv m-spin')}${at(148, 48, 14, 'mv m-spin')}<path d="M28 21h48v54H28zM76 75h48v54H76zM124 21h48v54h-48zM76 21h48M172 75v54" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path class="mv m-line" d="M124 129h48" stroke="#1c7fd6" stroke-width="7" pathLength="100"/>${A(12, (i) => `<circle cx="${28 + (i % 4) * 48}" cy="${21 + (i >> 2) * 54}" r="7" fill="${INK}"/>`)}`,
};
export const poster = (g) => `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${POSTER[g]}</svg>`;

// ---- the playground itself -----------------------------------------------------
export const wavy = (t) => `<span class="wavy" aria-label="${t}">${[...t].map((l, i) => `<i aria-hidden="true" style="--i:${i}">${l === ' ' ? '&nbsp;' : l}</i>`).join('')}</span>`;
export const CLOUD = '<svg viewBox="0 0 160 80" aria-hidden="true"><path d="M30 76a24 24 0 0 1-3-48A34 34 0 0 1 90 18a28 28 0 0 1 44 18 21 21 0 0 1-2 40z"/></svg>';
export const floats = (n) => Array.from({ length: n }, (_, i) => { const k = (i * 37) % 100, z = 22 + (i * 17) % 34; return `<i style="left:${(i * 61.8) % 100}%;top:${k}%;width:${z}px;height:${z}px;--d:${11 + (i * 7) % 12}s;--w:${-((i * 5) % 17)}s">${[coin(), '<b class="f-ball"></b>', '<b class="f-ring"></b>', '<svg viewBox="0 0 24 24"><path fill="#ffe14d" d="M12 1l3.200 7 7.600.800-5.700 5.100 1.600 7.500L12 17.600l-6.700 3.800 1.600-7.500L1.200 8.800 8.800 8z"/></svg>'][i % 4]}</i>`; }).join('');

// Mochi, the park's white bunny
export const mascot = (cls = '', o = {}) => pet('die', { cls: `mascot ${cls}`, ...o });
// rank badges: one color per tier, one to three pips for the step
const TIER = [['#ffb98a', '#e0864f'], ['#e3eaf6', '#a9b7d1'], ['#ffe475', '#f2b705'], ['#d9c8ff', '#9b7bf0'], ['#5b6796', '#3d2a80'], ['#ff9fce', '#f0509a']];
export const badge = (r, cls = '') => { const [a, b] = TIER[r.division], pips = r.step ? 4 - r.step : 0, top = r.division === 5; return `<svg class="badge ${cls}" viewBox="0 0 64 72" aria-hidden="true"><path d="M32 4 58 13v24c0 16-11 26-26 31C17 63 6 53 6 37V13z" fill="${a}" stroke="#2a1259" stroke-width="5" stroke-linejoin="round"/><path d="M32 7v58C18 60 9 51 9 37V15z" fill="#fff" opacity=".28"/>${top ? '<path d="M17 44V26l8 7 7-12 7 12 8-7v18z" fill="#ffd93b" stroke="#2a1259" stroke-width="4" stroke-linejoin="round"/>' : Array.from({ length: pips }, (_, i) => `<path d="M18 ${(pips === 1 ? 40 : pips === 2 ? 35 : 30) + i * 11}l14-9 14 9" fill="none" stroke="#2a1259" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 ${(pips === 1 ? 40 : pips === 2 ? 35 : 30) + i * 11}l14-9 14 9" fill="none" stroke="${b === '#3d2a80' ? '#8fd0ff' : '#fff'}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`; };
