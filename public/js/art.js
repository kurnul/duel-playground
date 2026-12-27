// Avatars, card patterns, trails and game posters. All drawn here as vectors.
export const INK = '#22305c', LIME = '#8fd0ff', VIO = '#ffa6cf', CHALK = '#ffffff';
const G = {
  bolt: '<path d="M37 5 12 36h15l-5 23 28-34H34z"/>',
  die: '<path fill-rule="evenodd" d="M13 8h38l5 5v38l-5 5H13l-5-5V13zm8 8a5 5 0 1 0 .1 0zm22 0a5 5 0 1 0 .1 0zM32 27a5 5 0 1 0 .1 0zM21 38a5 5 0 1 0 .1 0zm22 0a5 5 0 1 0 .1 0z"/>',
  cat: '<path fill-rule="evenodd" d="M9 6l13 10h20L55 6v33c0 11-10 19-23 19S9 50 9 39zm12 24a4.500 6 0 1 0 .1 0zm22 0a4.500 6 0 1 0 .1 0zM28 44h8l-4 5z"/>',
  eight: '<path fill-rule="evenodd" d="M32 5a27 27 0 1 0 .1 0zm0 12a15 15 0 1 1-.1 0zm0 4a5.500 5.500 0 0 0-4 9.300 6 6 0 1 0 8 0A5.500 5.500 0 0 0 32 21zm0 3.500a2 2 0 1 1-.1 0zm0 7.500a2.600 2.600 0 1 1-.1 0z"/>',
  cup: '<path d="M10 7h44v7h-3l-6 44H19L13 14h-3zM19.500 21l1.300 9h22.400l1.300-9z" fill-rule="evenodd"/>',
  stick: '<circle cx="32" cy="17" r="12"/><path d="M28 27h8v15h-8zM10 42h44v15H10z"/>',
  flame: '<path fill-rule="evenodd" d="M34 3c3 12 18 18 18 36 0 12-9 20-20 20s-20-8-20-20c0-9 5-13 7-20 5 3 6 7 6 11 6-6 10-14 9-27zm-1 33c-3 5-8 7-8 13a7.500 7.500 0 0 0 15 0c0-5-4-8-7-13z"/>',
  planet: '<path fill-rule="evenodd" d="M32 13a19 19 0 0 1 18 13c8-1 12 0 12 3 0 5-16 13-33 17S1 48 1 43c0-3 5-6 12-10A19 19 0 0 1 32 13zM15 37c-5 3-7 4-7 5 3 2 14 1 24-2 12-3 22-8 23-10-1 0-2 0-4 .3A40 40 0 0 1 30 38c-6 1-11 1-15-1z"/><path d="M20 48c4-.4 8-1 12-2s8-2 12-4a19 19 0 0 1-24 6z"/>',
  eye: '<path fill-rule="evenodd" d="M2 32c8-14 18-21 30-21s22 7 30 21c-8 14-18 21-30 21S10 46 2 32zm30-13a13 13 0 1 0 .1 0zm0 7a6 6 0 1 1-.1 0z"/>',
  robot: '<path fill-rule="evenodd" d="M29 3h6v9h17v34H12V12h17zM20 21v9h9v-9zm15 0v9h9v-9zM20 36v4h24v-4zM18 50h28v9H18zM3 22h6v14H3zm52 0h6v14h-6z"/>',
  skull: '<path fill-rule="evenodd" d="M32 4c15 0 25 10 25 23 0 8-4 14-10 18v13H36v-7h-8v7H17V45C11 41 7 35 7 27 7 14 17 4 32 4zM21 24a7 7 0 1 0 .1 0zm22 0a7 7 0 1 0 .1 0zM32 37l-4 7h8z"/>',
  rocket: '<path fill-rule="evenodd" d="M32 2c10 9 13 19 13 28l9 11v11l-13-6H23l-13 6V41l9-11c0-9 3-19 13-28zm0 18a6 6 0 1 0 .1 0z"/><path d="M26 50h12l-6 13z"/>',
  shark: '<path fill-rule="evenodd" d="M2 38c10-12 20-15 28-15L42 6c1 8 2 14 5 19 6 3 11 7 15 13l-9 2-5 8-5-6-6 8-5-7-6 6-5-7-7 4-3-6zm46-7a3 3 0 1 0 .1 0z"/>',
  gem: '<path fill-rule="evenodd" d="M14 8h36l12 17-30 34L2 25zM17 14l-7 9h10l4-9zm13 0-4 9h12l-4-9zm10 0 4 9h10l-7-9zM12 29l14 17-6-17zm14 0 6 20 6-20zm18 0-6 17 14-17z"/>',
  crown: '<path d="M5 15l14 13L32 7l13 21 14-13-6 33H11zM11 52h42v7H11z"/>',
  peak: '<path fill-rule="evenodd" d="M32 5l30 52H2zm0 14-9 16 5 4 4-5 4 5 5-4z"/>',
};
export const avatar = (id, bg = CHALK, cls = '', ink = INK) => `<svg class="av ${cls}" viewBox="0 0 64 64" aria-hidden="true"><path d="M0 0h64v64H0z" fill="${bg}"/><g transform="translate(9 9) scale(.72)" fill="${ink}">${G[id] ?? G.bolt}</g></svg>`;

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
export const SWING = `<svg viewBox="0 0 300 260" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M40 250 70 20h160l30 230M70 20 100 250M230 20l-30 230" stroke="#8fd0ff" stroke-width="12"/><path d="M62 20h176" stroke="#ff8fc3" stroke-width="14"/><g class="sw a"><path d="M112 24v136M142 24v136" stroke="#22305c" stroke-width="4"/><path d="M104 162h46" stroke="#ffd93b" stroke-width="13"/></g><g class="sw b"><path d="M166 24v136M196 24v136" stroke="#22305c" stroke-width="4"/><path d="M158 162h46" stroke="#ffd93b" stroke-width="13"/></g></g><g class="sw a">${at(127, 134, 22)}</g></svg>`;
export const SLIDE = `<svg viewBox="0 0 320 280" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M238 270V84M286 270V84M238 120h48M238 156h48M238 192h48M238 228h48" stroke="#ffd93b" stroke-width="11"/><path d="M232 84C160 92 150 236 26 252" stroke="#ff8fc3" stroke-width="34"/><path d="M232 76C160 84 150 228 26 244" stroke="#ffc2dc" stroke-width="16"/></g><path d="M224 78V30l38-24 38 24v48z" fill="#cfe9ff"/><path d="M214 34l48-32 48 32z" fill="#6fc0ff"/>${[0, 1.5, 3].map((d) => `<g>${at(0, 0, 17)}<animateMotion dur="4.500s" begin="${-d}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.12;.8;1" keyPoints="0;.02;.94;1" keySplines=".4 0 .6 1;.5 0 .8 .6;.2 .6 .4 1" path="M262 58 232 60C160 68 150 212 26 228L-30 230"/></g>`).join('')}</svg>`;
export const floats = (n) => Array.from({ length: n }, (_, i) => { const k = (i * 37) % 100, z = 22 + (i * 17) % 34; return `<i style="left:${(i * 61.8) % 100}%;top:${k}%;width:${z}px;height:${z}px;--d:${11 + (i * 7) % 12}s;--w:${-((i * 5) % 17)}s">${[coin(), '<b class="f-ball"></b>', '<b class="f-ring"></b>', '<svg viewBox="0 0 24 24"><path fill="#ffe58a" d="M12 1l3.200 7 7.600.800-5.700 5.100 1.600 7.500L12 17.600l-6.700 3.800 1.600-7.500L1.200 8.800 8.800 8z"/></svg>'][i % 4]}</i>`; }).join('');
