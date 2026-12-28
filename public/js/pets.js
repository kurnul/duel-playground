// Every pet in the park, drawn here. One squishy body, sixteen animals. viewBox is 0 0 200 200, feet at y 192.
const EYE = '#2a1259';
// body, shade (also the outline), belly, accent
export const COLORS = [['#ffd84a', '#e59a00', '#fff3bd', '#ff8a3d'], ['#ff8fc8', '#d93f91', '#ffe0f0', '#fff06b'], ['#5fd0ff', '#1787cf', '#dcf5ff', '#ff8fc8'], ['#5ff0b0', '#0fa56c', '#dcffee', '#ffd84a'], ['#ff9b54', '#d9591a', '#ffe6cf', '#fff06b'], ['#c3a0ff', '#7a45d6', '#efe5ff', '#5ff0b0'], ['#ff7f7f', '#cf3a4b', '#ffe0dc', '#ffd84a'], ['#c8f04f', '#76a50b', '#f5ffd6', '#ff8fc8']];
const WHITE = ['#ffffff', '#b9a3ea', '#f3ecff', '#ff7fbf'];
const e = (x, y, rx, ry, f, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${x2}/>`, two = (f) => f + `<g transform="matrix(-1 0 0 1 200 0)">${f}</g>`;
const EAR = { // behind the head. b body, s shade, l belly, a accent
  bunny: (b, s, l, a) => `<g class="ear l"><path d="M80 66C52 44 42 4 58-6 78-16 98 20 98 60z" fill="${b}" stroke="${s}"/><path d="M81 50C67 34 60 12 65 6 74 4 84 26 87 48z" fill="${a}" stroke="none"/></g><g class="ear r"><path d="M112 62C112 26 128-2 146 2 160 8 154 24 172 34 188 44 178 62 162 56 146 50 146 60 134 72z" fill="${b}" stroke="${s}"/><path d="M125 54C126 34 134 18 141 18 148 24 142 34 152 42 142 42 136 48 130 58z" fill="${a}" stroke="none"/></g>`,
  cat: (b, s, l, a) => two(`<path class="ear l" d="M36 84C30 50 32 24 42 18 54 18 74 36 88 52z" fill="${b}" stroke="${s}"/><path d="M50 60C46 46 46 38 49 34 56 38 64 46 70 54z" fill="${a}" stroke="none"/>`),
  round: (b, s, l, a) => two(`<circle cx="52" cy="50" r="25" fill="${b}" stroke="${s}"/><circle cx="53" cy="52" r="12" fill="${a}" stroke="none"/>`),
  big: (b, s, l, a) => two(`<ellipse class="ear l" cx="30" cy="84" rx="33" ry="40" fill="${b}" stroke="${s}"/><ellipse cx="29" cy="86" rx="18" ry="25" fill="${a}" stroke="none"/>`),
  chick: (b, s, l, a) => `<path class="ear l" d="M100 52C78 40 74 18 84 10 92 16 94 22 96 30 96 14 104 4 114 4 118 14 112 24 108 32 116 24 124 24 130 28 128 42 114 52 100 52z" fill="${a}" stroke="${s}"/>`,
  octo: (b, s) => '',
  frog: (b, s, l) => two(`<circle cx="62" cy="52" r="27" fill="${b}" stroke="${s}"/>`),
  axo: (b, s, l, a) => two(`<g class="ear l" fill="none" stroke-linecap="round"><path d="M44 80 12 58M38 98 4 96M42 114 12 130" stroke="${s}" stroke-width="21"/><path d="M44 80 12 58M38 98 4 96M42 114 12 130" stroke="${a}" stroke-width="10"/></g>`),
  owl: (b, s, l, a) => two(`<path class="ear l" d="M44 72C32 46 32 26 38 16 54 28 72 36 86 48z" fill="${a}" stroke="${s}"/>`),
  dragon: (b, s, l, a) => two(`<path d="M66 54C54 38 52 22 58 8 72 16 82 30 86 48z" fill="${a}" stroke="${s}"/><path class="ear l" d="M34 112C8 104-2 82 2 58 14 66 20 66 26 60 32 72 38 76 44 78z" fill="${a}" stroke="${s}"/>`) + `<path d="M88 46 100 18 112 46z" fill="${a}" stroke="${s}"/>`,
  shark: (b, s) => `<path class="ear l" d="M82 52C88 24 102 4 124 0 120 20 124 36 134 54z" fill="${b}" stroke="${s}"/>` + two(`<path d="M34 118C14 122 4 136 2 152 20 154 34 148 42 140z" fill="${b}" stroke="${s}"/>`),
  uni: (b, s, l, a) => two(`<path class="ear l" d="M44 72C36 50 40 34 48 28 62 34 72 44 78 54z" fill="${b}" stroke="${s}"/>`) + `<path d="M86 54 104-10 118 54z" fill="#ffd84a" stroke="#e59a00"/><path d="M92 34l20-8M96 18l12-5" stroke="#e59a00" stroke-width="5"/>`,
  lion: (b, s, l, a) => `<path class="mane" d="M100 14 118 28 140 20 148 42 172 46 170 70 190 84 178 104 188 126 166 136 160 158 136 156 100 172 64 156 40 158 34 136 12 126 22 104 10 84 30 70 28 46 52 42 60 20 82 28z" fill="${a}" stroke="${s}"/>`,
  star: (b, s, l, a) => EAR.cat(b, s, l, a),
};
const TOP = { // over the body, under the face
  dog: (b, s, l, a) => two(`<path class="ear l" d="M62 48C28 34 8 62 16 112 24 128 44 124 48 104 50 84 58 70 72 58z" fill="${a}" stroke="${s}"/>`),
  frog: () => two(`<circle cx="62" cy="52" r="17" fill="#fff" stroke="none"/>`),
  owl: (b, s, l) => two(`<circle cx="70" cy="104" r="31" fill="${l}" stroke="none"/>`),
  panda: () => two(e(68, 106, 26, 24, '#3c2a66', 'transform="rotate(-24 68 106)" stroke="none"')),
  fox: (b, s) => `<path d="M31 112C54 104 82 118 100 134 118 118 146 104 169 112 170 150 142 166 100 166 58 166 30 150 31 112z" fill="#fff" stroke="none"/>`,
  shark: () => `<path d="M42 134C70 146 130 146 158 134 154 172 130 180 100 180 70 180 46 172 42 134z" fill="#fff" stroke="none"/>`,
  uni: (b, s, l, a) => `<path d="M112 48C134 40 166 58 172 92 176 112 168 118 162 106 158 88 142 78 126 72 116 66 108 56 112 48z" fill="${a}" stroke="${s}"/>`,
  star: () => `<path d="M100 44l7 14 15 2-11 10 3 15-14-7-14 7 3-15-11-10 15-2z" fill="#ffd84a" stroke="none"/>`,
  spots: () => `${e(142, 78, 17, 13, '#ffb3d9', 'stroke="none"')}`,
  tiger: (b, s) => `<path d="M100 46v20M82 48l4 15M118 48l-4 15M34 122l17 3M166 122l-17 3M37 140l15 0M163 140l-15 0" stroke="${s}" stroke-width="8" stroke-linecap="round" fill="none"/>`,
};
// species: [name, colours, ears, over, mouth]
export const PETS = {
  die: ['Mochi', WHITE, 'bunny', null, 'cat'], bolt: ['Zip', COLORS[0], 'chick', null, 'beak'], cat: ['Tango', COLORS[4], 'cat', 'tiger', 'cat'], eight: ['Octo', COLORS[1], 'octo', null, 'smile'],
  cup: ['Bubs', COLORS[2], 'round', null, 'cat'], stick: ['Ribbit', COLORS[3], 'frog', 'frog', 'wide'], flame: ['Ember', COLORS[6], 'cat', 'fox', 'cat'], planet: ['Axel', ['#ffc0dd', '#e05a9c', '#ffe9f3', '#ff5fa2'], 'axo', null, 'wide'],
  eye: ['Hoot', ['#5fe3d8', '#12958f', '#e0fffb', '#ffb74a'], 'owl', 'owl', 'beak'], robot: ['Peanut', ['#8fb6ff', '#3f66cf', '#e3ecff', '#ffb3d9'], 'big', null, 'trunk'], skull: ['Bao', ['#ffffff', '#8b78bd', '#f3ecff', '#3c2a66'], 'round', 'panda', 'cat'], rocket: ['Drago', COLORS[7], 'dragon', null, 'fang'],
  shark: ['Chomp', ['#4fb3ff', '#1467b8', '#fff', '#fff'], 'shark', 'shark', 'teeth'], gem: ['Prism', ['#e3ceff', '#9a68e0', '#faf4ff', '#5fd0ff'], 'uni', 'uni', 'smile'], crown: ['Rory', COLORS[0].with(3, '#ff8a3d'), 'lion', null, 'cat'], peak: ['Nova', ['#5a43d6', '#2a1a8f', '#a99bff', '#ff8fc8'], 'star', 'star', 'cat'],
  pup: ['Biscuit', ['#ffcf9a', '#b8692b', '#fff2e0', '#a35a2a'], null, 'dog', 'cat'],
};
const MOUTH = {
  cat: '<path d="M93 124h14l-7 8z" fill="#ff5f9e" stroke="none"/><path d="M84 134Q92 144 100 134 108 144 116 134" fill="none"/>', smile: '<path d="M84 128Q100 150 116 128z" fill="#2a1259"/><path d="M91 137q9-6 18 0-9 10-18 0z" fill="#ff7fa8" stroke="none"/>',
  beak: '<path d="M84 124Q100 112 116 124 110 142 100 142 90 142 84 124z" fill="#ff8a3d" stroke="#d9591a"/><path d="M87 126h26" stroke="#d9591a"/>', wide: '<path d="M70 126Q100 152 130 126" fill="none"/>', fang: '<path d="M78 126Q100 146 122 126" fill="none"/><path d="M86 132l5 11 6-8z" fill="#fff" stroke="none"/>',
  teeth: '<path d="M68 130Q100 166 132 130z" fill="#2a1259"/><path d="M71 131l8 11 7-10 7 12 7-12 7 12 7-12 7 10 8-11z" fill="#fff" stroke="none"/>', trunk: '<path d="M100 118C98 142 104 156 122 152" fill="none" stroke="#3f66cf" stroke-width="25" stroke-linecap="round"/><path d="M100 118C98 142 104 156 122 152" fill="none" stroke="#8fb6ff" stroke-width="15" stroke-linecap="round"/>',
  ko: '<path d="M86 138Q93 128 100 138 107 148 114 138" fill="none"/>', yell: '<path d="M80 122Q100 114 120 122 122 152 100 152 78 152 80 122z" fill="#2a1259"/><path d="M88 142q12-9 24 0-12 13-24 0z" fill="#ff7fa8" stroke="none"/>',
};
const eyes = (mood, y, x) => { const L = 100 - x, R = 100 + x;
  if (mood === 'ko') return [L, R].map((c) => `<path d="M${c - 11} ${y - 11}l22 22M${c + 11} ${y - 11}l-22 22" stroke-width="8" fill="none"/>`).join('');
  if (mood === 'hurt') return `<path d="M${L - 12} ${y - 10}l22 10-22 10M${R + 12} ${y - 10}l-22 10 22 10" stroke-width="8" fill="none"/>`;
  if (mood === 'happy') return [L, R].map((c) => `<path d="M${c - 14} ${y + 5}q14-22 28 0" stroke-width="8" fill="none"/>`).join('');
  return `<g class="eye" stroke="none">${[L, R].map((c) => e(c, y, 15, 18, EYE) + e(c + 5, y - 7, 6.5, 7.5, '#fff') + e(c - 5, y + 7, 3.4, 3.6, '#fff')).join('')}</g>${mood === 'mad' ? `<path d="M${L - 15} ${y - 27}l25 9M${R + 15} ${y - 27}l-25 9" stroke-width="8" fill="none"/>` : ''}`; };
const GLOVE = (x, c = '#ff4f8b') => `<circle cx="${x}" cy="148" r="20" fill="${c}" stroke="#a81350"/><path d="M${x - 12} 140q5-8 13-8" stroke="#fff" fill="none" opacity=".8"/>`;
// the drawing itself, without its svg tag. tint: use another set of colours. gloves: ready for a match
export function petBody(id, { tint = null, mood = '', gloves = false, arms = true } = {}) {
  const [, own, ear, top, mouth] = PETS[id] ?? PETS.die, col = tint === null ? own : COLORS[tint % COLORS.length], [b, s, l, a] = col, frog = ear === 'frog', octo = ear === 'octo';
  const legs = octo ? [34, 62, 100, 138, 166].map((x, i) => `<path class="leg" d="M${100 + (x - 100) * 0.7} 150Q${x} 160 ${x} 182" stroke="${s}" stroke-width="30"/><path d="M${100 + (x - 100) * 0.7} 146Q${x} 160 ${x} 182" stroke="${b}" stroke-width="18"/>`).join('') : two(`<ellipse cx="70" cy="180" rx="25" ry="14" fill="${id === 'bolt' ? '#ff8a3d' : b}" stroke="${s}"/>`);
  const m = mood === 'ko' || mood === 'hurt' ? 'ko' : mood === 'mad' && mouth !== 'beak' && mouth !== 'trunk' && mouth !== 'teeth' ? 'yell' : mouth;
  return `<g stroke-width="6.500" stroke-linejoin="round" stroke-linecap="round"><g fill="none">${legs}</g>${EAR[ear]?.(b, s, l, a) ?? ''}<path d="M100 42C146 42 174 76 174 118 174 160 146 182 100 182 54 182 26 160 26 118 26 76 54 42 100 42z" fill="${b}" stroke="${s}"/>${e(100, 164, 40, 15, l, 'stroke="none"')}<path d="M46 84Q56 62 78 55" stroke="#fff" stroke-width="10" fill="none" opacity=".65"/>${top && !(top === 'tiger' && tint !== null) ? TOP[top](b, s, l, a) : top ? TOP[top](b, s, l, a) : ''}<g stroke="${EYE}">${two(e(45, 128, 12, 7.5, '#ff6fae', 'stroke="none" opacity=".55"'))}${MOUTH[m]}${eyes(mood, frog ? 54 : 104, frog ? 38 : 32)}</g>${gloves ? `<g class="fist l">${GLOVE(28)}</g><g class="fist r">${GLOVE(172)}</g>` : arms && !octo && ear !== 'shark' ? `<g class="arm">${two(`<ellipse cx="36" cy="146" rx="12" ry="17" transform="rotate(28 36 146)" fill="${b}" stroke="${s}"/>`)}</g>` : ''}</g>`;
}
export const pet = (id, o = {}) => `<svg class="pet ${o.cls ?? ''}" viewBox="-12 -20 224 220" aria-hidden="true">${petBody(id, o)}</svg>`;
export const petName = (id) => (PETS[id] ?? PETS.die)[0];
// canvas copies, made once each
const imgs = new Map();
export function petImg(id, o = {}) { const k = `${id}|${o.tint ?? ''}|${o.mood ?? ''}|${o.gloves ? 1 : 0}`; let i = imgs.get(k); if (!i) { i = new Image(); i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="448" height="440" viewBox="-12 -20 224 220">${petBody(id, o)}</svg>`)}`; imgs.set(k, i); } return i; }
// a wallet always gets the same pet
const KINDS = Object.keys(PETS).filter((k) => k !== 'die');
export function petOf(w) { let h = 2166136261; for (const c of w) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h >>>= 0; return { id: KINDS[h % KINDS.length], tint: (h >>> 8) % COLORS.length }; }
