// Every sound is synthesised here, so there is nothing to download.
let ac, out, noise, muted = read(); 
function read() { try { return localStorage.getItem('dp-mute') === '1'; } catch { return false; } }
function wake() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = 0.5; out.connect(c).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); }
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { try { wake(); } catch {} }, { capture: true });
function tone(f, len, { type = 'sine', v = 0.3, to = f, at = 0, a = 0.004 } = {}) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); }
function hiss(f, len, { q = 1, v = 0.3, type = 'bandpass', at = 0, to = f } = {}) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5, len + 0.02); }
const PENTA = (i) => 392 * 2 ** ((Math.floor(i / 5) * 12 + [0, 2, 4, 7, 9][i % 5]) / 12);
const S = {
  tap: () => tone(520, 0.05, { type: 'square', v: 0.06, to: 380 }),
  press: () => { tone(150, 0.12, { v: 0.5, to: 60 }); hiss(1800, 0.04, { v: 0.2 }); },
  tick: () => tone(980, 0.035, { type: 'square', v: 0.05 }),
  blip: () => tone(300, 0.16, { type: 'triangle', v: 0.1, to: 420 }),
  found: () => { [392, 523, 784].forEach((f, i) => tone(f, 0.16, { type: 'square', v: 0.12, at: i * 0.07 })); },
  slam: () => { tone(110, 0.4, { v: 0.8, to: 34 }); hiss(500, 0.28, { v: 0.5, to: 120, type: 'lowpass' }); },
  go: () => { tone(660, 0.1, { type: 'square', v: 0.12 }); tone(990, 0.26, { type: 'square', v: 0.12, at: 0.1 }); },
  turn: () => { tone(587, 0.09, { type: 'triangle', v: 0.22 }); tone(880, 0.14, { type: 'triangle', v: 0.22, at: 0.08 }); },
  good: () => { tone(659, 0.09, { type: 'triangle', v: 0.25 }); tone(988, 0.2, { type: 'triangle', v: 0.25, at: 0.07 }); },
  big: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { type: 'triangle', v: 0.24, at: i * 0.06 })),
  bad: () => { tone(220, 0.16, { type: 'sawtooth', v: 0.1, to: 160 }); tone(165, 0.26, { type: 'sawtooth', v: 0.1, to: 110, at: 0.12 }); },
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, 0.22, { type: 'square', v: 0.11, at: i * 0.1 }); tone(f / 2, 0.22, { type: 'triangle', v: 0.16, at: i * 0.1 }); }),
  lose: () => [392, 349, 311, 233].forEach((f, i) => tone(f, 0.32, { type: 'triangle', v: 0.2, at: i * 0.17 })),
  count: () => tone(1200 + Math.random() * 60, 0.025, { type: 'square', v: 0.03 }),
  // game sounds, called with a loudness 0..1
  c: (v) => { tone(1900, 0.045, { v: 0.35 * v + 0.03, to: 1400 }); hiss(4200, 0.02, { v: 0.25 * v }); },
  w: (v) => tone(170, 0.09, { v: 0.45 * v + 0.03, to: 90 }),
  p: () => { tone(240, 0.16, { v: 0.4, to: 80 }); tone(130, 0.14, { v: 0.35, to: 70, at: 0.09 }); },
  cue: (v) => { tone(820, 0.05, { type: 'triangle', v: 0.2 + 0.3 * v, to: 420 }); hiss(2600, 0.03, { v: 0.2 }); },
  whoosh: (v = 0.6) => hiss(500, 0.22, { v: 0.16 * v, to: 1600, q: 0.8 }),
  b: (v) => tone(520, 0.05, { type: 'triangle', v: 0.35 * v + 0.05, to: 300 }),
  r: (v) => { tone(330, 0.14, { type: 'triangle', v: 0.22 * v + 0.03, to: 300 }); tone(910, 0.08, { v: 0.1 * v }); },
  s: () => { hiss(900, 0.2, { v: 0.35, to: 300 }); tone(300, 0.14, { v: 0.3, to: 520 }); },
  k: (v) => tone(120, 0.12, { v: 0.6 * v + 0.1, to: 70 }),
  n: () => { hiss(3800, 0.2, { v: 0.35, to: 1500, q: 0.7 }); },
  h: () => { [0, 0.06, 0.11].forEach((at, i) => tone(700 - i * 90, 0.05, { type: 'triangle', v: 0.3, at })); },
  d: () => { hiss(700, 0.4, { v: 0.5, to: 180, type: 'lowpass' }); tone(420, 0.2, { v: 0.15, to: 120 }); },
  thunk: () => { tone(190, 0.08, { v: 0.6, to: 80 }); hiss(1500, 0.03, { v: 0.35 }); },
  boom: () => { tone(90, 0.5, { v: 0.8, to: 30 }); hiss(900, 0.45, { v: 0.6, to: 90, type: 'lowpass' }); },
  coins: (n) => { for (let i = 0; i <= n; i++) { tone(1180 + i * 130, 0.09, { type: 'square', v: 0.06, at: i * 0.055 }); tone(1760 + i * 130, 0.12, { type: 'triangle', v: 0.09, at: i * 0.055 + 0.03 }); } },
  hover: (i) => tone(PENTA(i % 8) / 2, 0.05, { type: 'triangle', v: 0.05 }),
  note: (i) => { tone(PENTA(Math.min(i, 14)), 0.11, { type: 'triangle', v: 0.16 }); hiss(3200, 0.02, { v: 0.07 }); },
  hit: (v) => { tone(PENTA(Math.round(v * 14)) * 0.75, 0.07, { type: 'square', v: 0.075 }); tone(170, 0.06, { v: 0.4, to: 80 }); hiss(1700, 0.025, { v: 0.25 }); },
  warn: () => [0, 0.1, 0.2].forEach((at) => tone(740, 0.06, { type: 'square', v: 0.11, at })),
  drop: () => tone(420, 0.14, { type: 'sine', v: 0.16, to: 880 }),
  squeak: (i) => { const f = 620 + (i % 6) * 70; tone(f, 0.09, { type: 'triangle', v: 0.22, to: f * 1.6 }); tone(f * 1.5, 0.1, { type: 'triangle', v: 0.18, to: f, at: 0.08 }); },
  line: () => hiss(2400, 0.09, { v: 0.2, to: 3400, q: 2 }),
};
export const sfx = {
  play(k, v = 1) { if (muted || !ac || ac.state !== 'running' || document.hidden && k !== 'found') return; try { S[k]?.(v); } catch {} },
  get muted() { return muted; },
  toggle() { muted = !muted; try { localStorage.setItem('dp-mute', muted ? '1' : '0'); } catch {} return muted; },
};
